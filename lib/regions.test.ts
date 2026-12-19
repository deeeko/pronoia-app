import test from "node:test";
import assert from "node:assert/strict";
import {
  GLOBAL_PACK,
  PACKS,
  callingCodeForCountry,
  packByCode,
  packCompleteness,
  packFromTimezone,
} from "./regions";

test("every region pack is valid, sourced and has a unique code", () => {
  assert.ok(PACKS.length >= 16);
  const codes = new Set<string>();
  for (const pack of PACKS) {
    assert.match(pack.code, /^[A-Z]{2}$/);
    assert.ok(pack.country.trim(), `${pack.code} country`);
    assert.ok(pack.language.trim(), `${pack.code} language`);
    assert.ok(pack.units.trim(), `${pack.code} units`);
    assert.ok(pack.handover.trim(), `${pack.code} handover`);
    for (const key of ["main", "ambulance", "police", "fire", "medical"] as const) {
      assert.ok(pack.numbers[key].trim(), `${pack.code} ${key}`);
    }
    assert.equal(codes.has(pack.code), false, `duplicate code ${pack.code}`);
    codes.add(pack.code);
    assert.ok(Array.isArray(pack.sources) && pack.sources.length > 0, `${pack.code} sources`);
    assert.ok(pack.checked, `${pack.code} checked date`);
    if (pack.crisis) {
      for (const line of pack.crisis) {
        assert.ok(line.name.trim(), `${pack.code} crisis name`);
        assert.ok(line.number.trim(), `${pack.code} crisis number`);
      }
    }
  }
  assert.equal(GLOBAL_PACK.code, "ZZ");
  assert.equal(packByCode("ZZ"), GLOBAL_PACK);
});

test("new packs are present and crisis lines are only where given", () => {
  for (const code of ["CA", "DE", "ES", "MX", "NZ", "IE", "NL", "SE"]) {
    assert.ok(PACKS.some((pack) => pack.code === code), `missing ${code}`);
  }
  assert.equal(packByCode("CA").numbers.main, "911");
  assert.equal(packByCode("DE").numbers.police, "110");
  assert.equal(packByCode("NZ").numbers.main, "111");
  assert.deepEqual(packByCode("CA").crisis?.map((line) => line.number), ["988"]);
  assert.deepEqual(packByCode("ES").crisis?.map((line) => line.number), ["024"]);
  assert.equal(packByCode("DE").crisis, undefined);
});

test("pack completeness and timezone hints cover the new packs", () => {
  const canada = packCompleteness(packByCode("CA"));
  assert.deepEqual(canada, {
    numbers: true,
    firstAid: true,
    helplines: true,
    score: 3,
    max: 3,
  });
  const germany = packCompleteness(packByCode("DE"));
  assert.equal(germany.numbers, true);
  assert.equal(germany.firstAid, true);
  assert.equal(germany.helplines, false);
  assert.equal(germany.score, 2);

  assert.equal(packFromTimezone("America/Toronto", "en").code, "CA");
  assert.equal(packFromTimezone("Europe/Berlin", "de").code, "DE");
  assert.equal(packFromTimezone("Pacific/Auckland", "en").code, "NZ");
  assert.equal(callingCodeForCountry("NZ"), "+64");
});
