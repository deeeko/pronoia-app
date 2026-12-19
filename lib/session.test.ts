import test from "node:test";
import assert from "node:assert/strict";
import {
  STAY_SIGNED_IN_MAX_AGE_SECONDS,
  advanceAuthCache,
  applyStayPolicy,
  authCookieKey,
  isHttpsRequest,
  isRefreshReuseError,
  readAuthCookieSession,
  shouldSkipAuthRefresh,
  staySignedInFromCookie,
  type AuthCacheEntry,
} from "./session";
import { PROXY_AUTH_OPTIONS, SERVER_AUTH_OPTIONS } from "./supabase/config";

test("stay signed in is on by default and off only for 0", () => {
  assert.equal(staySignedInFromCookie(undefined), true);
  assert.equal(staySignedInFromCookie("1"), true);
  assert.equal(staySignedInFromCookie("0"), false);
});

test("stay signed in sets 30 day cookies; off sets session cookies", () => {
  const on = applyStayPolicy(
    { maxAge: 400 * 24 * 60 * 60, path: "/", sameSite: "lax", httpOnly: false },
    true,
    true,
  );
  assert.equal(on.maxAge, STAY_SIGNED_IN_MAX_AGE_SECONDS);
  assert.equal(on.path, "/");
  assert.equal(on.sameSite, "lax");
  assert.equal(on.httpOnly, false);
  assert.equal(on.secure, true);

  const off = applyStayPolicy(
    { maxAge: 400 * 24 * 60 * 60, expires: new Date(2030, 0, 1), path: "/" },
    false,
    false,
  );
  assert.equal("maxAge" in off, false);
  assert.equal("expires" in off, false);
  assert.equal(off.secure, false);
});

test("cookie removal stays a removal even when stay signed in is on", () => {
  const removal = applyStayPolicy({ maxAge: 0, path: "/" }, true, true);
  assert.equal(removal.maxAge, 0);
});

test("https is detected from the URL or forwarded header", () => {
  assert.equal(isHttpsRequest("https:", null), true);
  assert.equal(isHttpsRequest("http:", "https"), true);
  assert.equal(isHttpsRequest("http:", "http"), false);
});

test("server clients never refresh and the proxy is the refresh point", () => {
  assert.equal(SERVER_AUTH_OPTIONS.autoRefreshToken, false);
  assert.equal(SERVER_AUTH_OPTIONS.persistSession, false);
  assert.equal(PROXY_AUTH_OPTIONS.autoRefreshToken, true);
});

test("auth cookie keys handle chunks and ignore non-auth or empty cookies", () => {
  assert.equal(
    authCookieKey([
      { name: "pronoia_stay_signed_in", value: "1" },
      { name: "sb-project-auth-token.1", value: "bbb" },
      { name: "sb-project-auth-token.0", value: "aaa" },
      { name: "sb-project-auth-token", value: "" },
      { name: "other", value: "ccc" },
    ]),
    "sb-project-auth-token.0=aaa|sb-project-auth-token.1=bbb",
  );
  assert.equal(authCookieKey([]), "");
});

test("the proxy skips refresh while the access token has more than 60 seconds", () => {
  const now = Date.parse("2026-12-18T10:00:00.000Z");
  const exp = Math.floor(now / 1000) + 3600;
  const jwt = `x.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.sig`;
  const value =
    "base64-" +
    Buffer.from(
      JSON.stringify({ access_token: jwt, expires_at: exp }),
    ).toString("base64url");
  const cookie = [{ name: "sb-project-auth-token", value }];
  assert.deepEqual(readAuthCookieSession(cookie), {
    accessToken: jwt,
    expiresAt: exp,
  });
  assert.equal(shouldSkipAuthRefresh(cookie, now), true);
  assert.equal(shouldSkipAuthRefresh(cookie, exp * 1000 - 61_000), true);
  assert.equal(shouldSkipAuthRefresh(cookie, exp * 1000 - 60_000), false);
  assert.equal(shouldSkipAuthRefresh(cookie, exp * 1000), false);
  assert.equal(shouldSkipAuthRefresh([], now), false);

  const chunks = [
    { name: "sb-project-auth-token.0", value: value.slice(0, 30) },
    { name: "sb-project-auth-token.1", value: value.slice(30) },
  ];
  assert.equal(shouldSkipAuthRefresh(chunks, now), true);
});

test("refresh token reuse errors are recognised", () => {
  assert.equal(isRefreshReuseError("invalid_grant"), true);
  assert.equal(isRefreshReuseError("refresh_token_already_used"), true);
  assert.equal(isRefreshReuseError("refresh_token_reused"), true);
  assert.equal(isRefreshReuseError("refresh_token_reuse"), true);
  assert.equal(isRefreshReuseError("network_error"), false);
  assert.equal(isRefreshReuseError(null), false);
});

test("a newer rotated result updates older cache entries", () => {
  const cache = new Map<string, AuthCacheEntry<string>>();
  cache.set("old-a", { result: "token-b", resultCookieKey: "b", expiresAt: 100 });
  cache.set("old-b", { result: "token-b", resultCookieKey: "b", expiresAt: 100 });
  advanceAuthCache(cache, "b", "token-c", "c", 200, 60_000);
  assert.deepEqual(cache.get("old-a"), {
    result: "token-c",
    resultCookieKey: "c",
    expiresAt: 60_200,
  });
  assert.deepEqual(cache.get("old-b"), {
    result: "token-c",
    resultCookieKey: "c",
    expiresAt: 60_200,
  });
});
