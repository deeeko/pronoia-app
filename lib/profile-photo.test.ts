import test from "node:test";
import assert from "node:assert/strict";
import {
  centreSquareCrop,
  googlePhotoFromMetadata,
  MAX_PROFILE_PHOTO_BYTES,
  PROFILE_PHOTO_ERRORS,
  PROFILE_PHOTO_PREFIX,
  validateProfilePhotoDataUrl,
} from "./profile-photo";

function dataUrlForBytes(bytes: number): string {
  return `${PROFILE_PHOTO_PREFIX}${Buffer.alloc(bytes, 0xff).toString("base64")}`;
}

test("profile photo validator accepts a JPEG data URL under 120 KB", () => {
  const result = validateProfilePhotoDataUrl(dataUrlForBytes(1024));
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.bytes, 1024);

  const underLimit = validateProfilePhotoDataUrl(dataUrlForBytes(MAX_PROFILE_PHOTO_BYTES - 1));
  assert.equal(underLimit.ok, true);
});

test("profile photo validator rejects the wrong prefix and non-strings", () => {
  for (const value of [
    "data:image/png;base64,AAAA",
    "https://example.com/photo.jpg",
    "",
    null,
    undefined,
    123,
  ]) {
    const result = validateProfilePhotoDataUrl(value);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, PROFILE_PHOTO_ERRORS.prefix);
  }
});

test("profile photo validator rejects malformed base64", () => {
  for (const value of [
    `${PROFILE_PHOTO_PREFIX}`,
    `${PROFILE_PHOTO_PREFIX}not base64!!!`,
    `${PROFILE_PHOTO_PREFIX}abc`,
    `${PROFILE_PHOTO_PREFIX}====`,
    `${PROFILE_PHOTO_PREFIX}A===`,
  ]) {
    const result = validateProfilePhotoDataUrl(value);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, PROFILE_PHOTO_ERRORS.malformed);
  }
});

test("profile photo validator rejects a JPEG at or over 120 KB", () => {
  for (const bytes of [MAX_PROFILE_PHOTO_BYTES, MAX_PROFILE_PHOTO_BYTES + 1]) {
    const result = validateProfilePhotoDataUrl(dataUrlForBytes(bytes));
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, PROFILE_PHOTO_ERRORS.size);
  }
});

test("centre square crop takes the middle square from wide, tall and odd images", () => {
  assert.deepEqual(centreSquareCrop(400, 200), { sx: 100, sy: 0, size: 200 });
  assert.deepEqual(centreSquareCrop(200, 400), { sx: 0, sy: 100, size: 200 });
  assert.deepEqual(centreSquareCrop(300, 300), { sx: 0, sy: 0, size: 300 });
  assert.deepEqual(centreSquareCrop(301, 200), { sx: 50, sy: 0, size: 200 });
  assert.deepEqual(centreSquareCrop(0, 200), { sx: 0, sy: 0, size: 0 });
});

test("Google photo fallback reads avatar_url or picture from metadata", () => {
  assert.equal(
    googlePhotoFromMetadata({ avatar_url: "https://example.com/a.jpg" }),
    "https://example.com/a.jpg",
  );
  assert.equal(
    googlePhotoFromMetadata({ picture: "https://example.com/p.jpg" }),
    "https://example.com/p.jpg",
  );
  assert.equal(googlePhotoFromMetadata({ avatar_url: "javascript:alert(1)" }), null);
  assert.equal(googlePhotoFromMetadata(null), null);
  assert.equal(googlePhotoFromMetadata({}), null);
});
