import test from "node:test";
import assert from "node:assert/strict";
import {
  cardContactChangedEvent,
  cardMadeEvent,
  cardReplacedEvent,
  clampIdleMinutes,
  contactAddedEvent,
  contactRemovedEvent,
  deleteAccountRequestedEvent,
  downloadEverythingEvent,
  formatIdleMinutes,
  formatRecoveryCode,
  generateRecoveryCodes,
  hashPin,
  hashRecoveryCode,
  hashSecret,
  idleExpired,
  isValidPin,
  normaliseRecoveryCode,
  recoveryCodeFromBytes,
  recoveryCodeUsedEvent,
  recoveryCodesReplacedEvent,
  sharingChangedEvent,
  signedInEvent,
  signedOutEverywhereEvent,
  signedOutOnDeviceEvent,
  twoStepOffEvent,
  twoStepOnEvent,
  verifyPin,
  verifyPinWithUpgrade,
  verifyRecoveryCode,
} from "./security";

test("recovery codes are ten characters in two groups of five", () => {
  const code = recoveryCodeFromBytes(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]));
  assert.equal(code.length, 11);
  assert.equal(code[5], "-");
  assert.match(code, /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/);
  assert.equal(formatRecoveryCode("abcde12345"), "ABCDE-12345");
  assert.equal(normaliseRecoveryCode("abcde-12345"), "ABCDE12345");
});

test("eight recovery codes are made and only salted hashes verify", async () => {
  const { codes, hashes } = await generateRecoveryCodes();
  assert.equal(codes.length, 8);
  assert.equal(new Set(codes).size, 8);
  assert.equal(hashes.length, 8);
  for (const stored of hashes) {
    assert.match(stored, /^v1\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    assert.equal(stored.includes(codes[0]), false);
  }
  assert.equal(await verifyRecoveryCode(codes[0], hashes[0]), true);
  assert.equal(await verifyRecoveryCode(codes[1], hashes[0]), false);
  assert.equal(await verifyRecoveryCode(codes[0], "damaged"), false);

  const a = await hashRecoveryCode("ABCDE-12345", "00112233445566778899aabbccddeeff");
  const b = await hashRecoveryCode("ABCDE-12345", "00112233445566778899aabbccddeeff");
  assert.equal(a.hash, b.hash);
  const c = await hashRecoveryCode("ABCDE-12345", "ffeeddccbbaa99887766554433221100");
  assert.notEqual(a.hash, c.hash);
});

test("idle-lock minutes stay between 1 and 120", () => {
  assert.equal(clampIdleMinutes(0), 1);
  assert.equal(clampIdleMinutes(5), 5);
  assert.equal(clampIdleMinutes(121), 120);
  assert.equal(clampIdleMinutes(Number.NaN), 5);
  assert.equal(formatIdleMinutes(1), "1 minute");
  assert.equal(formatIdleMinutes(5), "5 minutes");
  assert.equal(idleExpired(1000, 1000 + 5 * 60_000, 5), true);
  assert.equal(idleExpired(1000, 1000 + 5 * 60_000 - 1, 5), false);
});

test("the device PIN is 4 to 6 digits and hashes with salted PBKDF2", async () => {
  assert.equal(isValidPin("1234"), true);
  assert.equal(isValidPin("123456"), true);
  assert.equal(isValidPin("123"), false);
  assert.equal(isValidPin("12a4"), false);
  assert.equal(isValidPin("1234567"), false);
  const salt = "00112233445566778899aabbccddeeff";
  const hashed = await hashPin("1234", salt);
  assert.match(hashed.stored, /^v2\$[0-9a-f]{32}\$210000\$[0-9a-f]{64}$/);
  assert.equal(hashed.stored.includes("1234"), false);
  assert.equal(hashed.salt, salt);
  assert.equal(await verifyPin("1234", hashed.stored), true);
  assert.equal(await verifyPin("4321", hashed.stored), false);
  assert.equal(await verifyPin("1234", "damaged"), false);

  const legacy = await hashSecret("1234", salt);
  assert.equal(legacy.stored.startsWith("v1$"), true);
  assert.equal(await verifyPin("1234", legacy.stored), true);
  const upgraded = await verifyPinWithUpgrade("1234", legacy.stored);
  assert.equal(upgraded.ok, true);
  assert.match(upgraded.upgraded ?? "", /^v2\$/);
  assert.equal(await verifyPin("1234", upgraded.upgraded ?? ""), true);
  const current = await verifyPinWithUpgrade("1234", hashed.stored);
  assert.equal(current.ok, true);
  assert.equal(current.upgraded, null);
  assert.equal((await verifyPinWithUpgrade("4321", hashed.stored)).ok, false);
});

test("security event builders use plain details", () => {
  assert.deepEqual(cardMadeEvent(), { kind: "security_change", detail: "Card made" });
  assert.deepEqual(cardReplacedEvent(), {
    kind: "security_change",
    detail: "Card code replaced",
  });
  assert.deepEqual(sharingChangedEvent("Allergies", true), {
    kind: "security_change",
    detail: "Allergies shown on your card",
  });
  assert.deepEqual(sharingChangedEvent("Allergies", false), {
    kind: "security_change",
    detail: "Allergies hidden from your card",
  });
  assert.deepEqual(cardContactChangedEvent(true), {
    kind: "security_change",
    detail: "Card contact shown",
  });
  assert.deepEqual(cardContactChangedEvent(false), {
    kind: "security_change",
    detail: "Card contact hidden",
  });
  assert.deepEqual(downloadEverythingEvent(), {
    kind: "security_change",
    detail: "Your data was downloaded",
  });
  assert.deepEqual(deleteAccountRequestedEvent(), {
    kind: "security_change",
    detail: "Account deletion requested",
  });
  assert.deepEqual(recoveryCodesReplacedEvent(), {
    kind: "security_change",
    detail: "Recovery codes replaced",
  });
  assert.deepEqual(contactAddedEvent("Ngozi"), {
    kind: "security_change",
    detail: "Contact added: Ngozi",
  });
  assert.deepEqual(contactRemovedEvent(""), {
    kind: "security_change",
    detail: "Contact removed",
  });
  assert.deepEqual(twoStepOnEvent("Pronoia authenticator"), {
    kind: "two_step_on",
    detail: "Pronoia authenticator",
  });
  assert.deepEqual(twoStepOffEvent(), {
    kind: "two_step_off",
    detail: "Two-step verification turned off",
  });
  assert.deepEqual(recoveryCodeUsedEvent(), {
    kind: "recovery_used",
    detail: "Recovery code used at two-step sign-in",
  });
  assert.deepEqual(signedOutEverywhereEvent(), {
    kind: "security_change",
    detail: "Signed out everywhere",
  });
  assert.deepEqual(signedInEvent(), { kind: "sign_in", detail: "Signed in with Google" });
  assert.deepEqual(signedOutOnDeviceEvent(), {
    kind: "sign_out",
    detail: "Signed out on this device",
  });
});
