import test from "node:test";
import assert from "node:assert/strict";
import {
  decryptText,
  encryptText,
  ENCRYPTED_PREFIX,
  isEncrypted,
  isFieldEncryptionEnabled,
} from "./server";

const KEY = Buffer.alloc(32, 7).toString("base64");

function withKey<T>(key: string | undefined, fn: () => T): T {
  const previous = process.env.PRONOIA_FIELD_KEY;
  if (key === undefined) delete process.env.PRONOIA_FIELD_KEY;
  else process.env.PRONOIA_FIELD_KEY = key;
  try {
    return fn();
  } finally {
    if (previous === undefined) delete process.env.PRONOIA_FIELD_KEY;
    else process.env.PRONOIA_FIELD_KEY = previous;
  }
}

test("encrypt and decrypt round-trip with a 32-byte key", () => {
  withKey(KEY, () => {
    assert.equal(isFieldEncryptionEnabled(), true);
    const cipher = encryptText("penicillin");
    assert.ok(cipher.startsWith(ENCRYPTED_PREFIX));
    assert.equal(isEncrypted(cipher), true);
    assert.notEqual(cipher, "penicillin");
    assert.equal(decryptText(cipher), "penicillin");
    assert.equal(encryptText("penicillin") === encryptText("penicillin"), false);
  });
});

test("plain values pass through unchanged", () => {
  withKey(KEY, () => {
    assert.equal(isEncrypted("plain text"), false);
    assert.equal(decryptText("plain text"), "plain text");
    assert.equal(decryptText(""), "");
  });
});

test("a changed GCM tag or ciphertext is rejected", () => {
  withKey(KEY, () => {
    const cipher = encryptText("peanut allergy");
    const parts = cipher.split(":");
    const tag = Buffer.from(parts[3], "base64");
    tag[0] ^= 1;
    parts[3] = tag.toString("base64");
    assert.throws(() => decryptText(parts.join(":")), /verified|invalid/i);

    const body = Buffer.from(parts[4], "base64");
    body[0] ^= 1;
    parts[4] = body.toString("base64");
    assert.throws(() => decryptText(parts.join(":")), /verified|invalid/i);
  });
});

test("missing or invalid key falls back to plain mode without throwing on write", () => {
  withKey(undefined, () => {
    assert.equal(isFieldEncryptionEnabled(), false);
    assert.equal(encryptText("penicillin"), "penicillin");
    assert.equal(decryptText("penicillin"), "penicillin");
    assert.equal(isEncrypted("penicillin"), false);
  });
  withKey(Buffer.alloc(16, 1).toString("base64"), () => {
    assert.equal(isFieldEncryptionEnabled(), false);
    assert.equal(encryptText("penicillin"), "penicillin");
  });
});

test("an encrypted value cannot be decrypted without the key", () => {
  const cipher = withKey(KEY, () => encryptText("penicillin"));
  withKey(undefined, () => {
    assert.throws(() => decryptText(cipher), /PRONOIA_FIELD_KEY/);
  });
});
