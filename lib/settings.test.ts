import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PERSON_SETTINGS,
  cToF,
  clampEmergencySpeed,
  clampVoiceSpeed,
  cmToIn,
  fToC,
  formatVoiceSpeed,
  inToCm,
  kgToLb,
  kmToMi,
  lbToKg,
  miToKm,
  parseStoredVoice,
  serializeStoredVoice,
  shouldSpeak,
} from "./settings";

test("the card starts protected", () => {
  assert.equal(DEFAULT_PERSON_SETTINGS.cardVisibility, "protected");
});

test("emergency voice speed is held between 0.8 and 1.25", () => {
  assert.equal(clampEmergencySpeed(0.5), 0.8);
  assert.equal(clampEmergencySpeed(0.8), 0.8);
  assert.equal(clampEmergencySpeed(1), 1);
  assert.equal(clampEmergencySpeed(1.25), 1.25);
  assert.equal(clampEmergencySpeed(2), 1.25);
  assert.equal(clampEmergencySpeed(Number.NaN), 1);
});

test("voice speed follows the 0.5 to 2 slider in steps of 0.1", () => {
  assert.equal(clampVoiceSpeed(0.2), 0.5);
  assert.equal(clampVoiceSpeed(1.24), 1.2);
  assert.equal(clampVoiceSpeed(1.26), 1.3);
  assert.equal(clampVoiceSpeed(3), 2);
  assert.equal(formatVoiceSpeed(1), "1.0×");
});

test("spoken replies follow the setting and the screen", () => {
  assert.equal(shouldSpeak("everywhere", "emergency"), true);
  assert.equal(shouldSpeak("everywhere", "other"), true);
  assert.equal(shouldSpeak("emergencies", "emergency"), true);
  assert.equal(shouldSpeak("emergencies", "other"), false);
  assert.equal(shouldSpeak("off", "emergency"), false);
  assert.equal(shouldSpeak("off", "other"), false);
});

test("unit conversions convert both ways", () => {
  assert.ok(Math.abs(miToKm(1) - 1.609344) < 1e-9);
  assert.ok(Math.abs(kmToMi(1.609344) - 1) < 1e-9);
  assert.ok(Math.abs(lbToKg(kgToLb(70)) - 70) < 1e-9);
  assert.ok(Math.abs(inToCm(cmToIn(2.54)) - 2.54) < 1e-9);
  assert.ok(Math.abs(cToF(0) - 32) < 1e-9);
  assert.ok(Math.abs(cToF(100) - 212) < 1e-9);
  assert.ok(Math.abs(fToC(98.6) - 37) < 1e-9);
});

test("a saved voice on this phone round-trips and rejects damaged data", () => {
  const voice = { voiceURI: "voice-1", name: "Phone voice", lang: "en-GB" };
  assert.deepEqual(parseStoredVoice(serializeStoredVoice(voice)), voice);
  assert.equal(parseStoredVoice(null), null);
  assert.equal(parseStoredVoice("not json"), null);
  assert.equal(parseStoredVoice(JSON.stringify({ name: "missing uri" })), null);
});
