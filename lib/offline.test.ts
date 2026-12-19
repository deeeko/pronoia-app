import test from "node:test";
import assert from "node:assert/strict";
import {
  buildOfflineCache,
  parseOfflineCache,
  sanitiseCard,
  sanitisePack,
  type CachedRegionPack,
} from "./offline";

const PACK: CachedRegionPack = {
  code: "GB",
  country: "United Kingdom",
  language: "en",
  units: "si",
  handover: "ATMIST",
  verified: null,
  complete: true,
  numbers: { main: "999", ambulance: "999", police: "999", fire: "999", medical: "999" },
  crisis: [{ name: "Samaritans", number: "116 123" }],
};

test("offline cache stores only the numbers and card front data", () => {
  const cache = buildOfflineCache(
    { ...PACK, extra: "not kept" } as CachedRegionPack,
    {
      front: { bloodGroup: "O+", lines: ["Allergic to penicillin"] },
      qrText: "https://example.test/c/abc",
      printed: "Dec 2026",
      secret: "not kept",
    } as never,
    "2026-12-17T10:00:00.000Z",
    true,
  );
  assert.deepEqual(cache, {
    version: 1,
    pack: PACK,
    card: {
      front: { bloodGroup: "O+", lines: ["Allergic to penicillin"] },
      qrText: "https://example.test/c/abc",
      printed: "Dec 2026",
    },
    savedAt: "2026-12-17T10:00:00.000Z",
  });
  assert.equal("extra" in cache.pack, false);
  assert.equal("secret" in (cache.card ?? {}), false);
});

test("offline cache keeps only the numbers when card keeping is off", () => {
  const cache = buildOfflineCache(
    PACK,
    {
      front: { bloodGroup: "O+", lines: ["Allergic to penicillin"] },
      qrText: "https://example.test/c/abc",
      printed: "Dec 2026",
    },
    "2026-12-17T10:00:00.000Z",
  );
  assert.deepEqual(cache, {
    version: 1,
    pack: PACK,
    card: null,
    savedAt: "2026-12-17T10:00:00.000Z",
  });
});

test("offline cache round-trips and rejects damaged data", () => {
  const cache = buildOfflineCache(PACK, null, "2026-12-17T10:00:00.000Z");
  const raw = JSON.stringify(cache);
  assert.deepEqual(parseOfflineCache(raw), cache);
  assert.equal(parseOfflineCache("not json"), null);
  assert.equal(parseOfflineCache(JSON.stringify({ ...cache, version: 2 })), null);
  assert.equal(parseOfflineCache(JSON.stringify({ ...cache, pack: { ...PACK, numbers: {} } })), null);
  assert.equal(parseOfflineCache(JSON.stringify({ ...cache, card: { qrText: 5 } })), null);
});

test("pack and card sanitisers reject missing required fields", () => {
  assert.equal(sanitisePack(null), null);
  assert.equal(sanitisePack({ ...PACK, numbers: { main: "999" } }), null);
  assert.equal(sanitiseCard({ front: { bloodGroup: null, lines: [1] }, qrText: "x", printed: "y" }), null);
  assert.deepEqual(sanitiseCard({ front: { bloodGroup: null, lines: [] }, qrText: "x", printed: "y" }), {
    front: { bloodGroup: null, lines: [] },
    qrText: "x",
    printed: "y",
  });
});
