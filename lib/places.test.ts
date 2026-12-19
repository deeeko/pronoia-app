import test from "node:test";
import assert from "node:assert/strict";
import {
  OVERPASS_ENDPOINTS,
  nextOverpassEndpoint,
  overpassElements,
} from "./places";

test("Overpass endpoints are tried in the fixed fallback order", () => {
  assert.deepEqual(
    OVERPASS_ENDPOINTS,
    [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.osm.ch/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
    ],
  );
  assert.equal(nextOverpassEndpoint(0), "https://overpass-api.de/api/interpreter");
  assert.equal(nextOverpassEndpoint(1), "https://overpass.osm.ch/api/interpreter");
  assert.equal(nextOverpassEndpoint(2), "https://overpass.kumi.systems/api/interpreter");
  assert.equal(nextOverpassEndpoint(3), null);
  assert.equal(nextOverpassEndpoint(-1), null);
});

test("only JSON with an elements array counts as an Overpass answer", () => {
  assert.deepEqual(overpassElements({ elements: [] }), []);
  assert.deepEqual(overpassElements({ elements: [{ lat: 1, lon: 2 }] }), [{ lat: 1, lon: 2 }]);
  assert.equal(overpassElements({}), null);
  assert.equal(overpassElements({ elements: "not an array" }), null);
  assert.equal(overpassElements(null), null);
  assert.equal(overpassElements("html"), null);
});
