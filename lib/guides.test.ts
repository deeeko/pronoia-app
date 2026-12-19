import test from "node:test";
import assert from "node:assert/strict";
import {
  FIRST_AID_GUIDES,
  HOW_TO_GUIDES,
  getFirstAidGuide,
  getHowToGuide,
} from "./guides";

test("the six first-aid guides are in the brief's order and have steps", () => {
  assert.deepEqual(
    FIRST_AID_GUIDES.map((guide) => guide.key),
    ["bleeding", "choking", "chest_pain", "allergic_reaction", "seizure", "stroke"],
  );
  for (const guide of FIRST_AID_GUIDES) {
    assert.ok(guide.title.length > 0);
    assert.ok(guide.summary.length > 0);
    assert.ok(guide.steps.length >= 4 && guide.steps.length <= 6);
    assert.equal(getFirstAidGuide(guide.key), guide);
  }
  assert.equal(getFirstAidGuide("burn"), null);
});

test("the eight how-to guides each have four to six steps and a real screen link", () => {
  assert.equal(HOW_TO_GUIDES.length, 8);
  assert.deepEqual(
    HOW_TO_GUIDES.map((guide) => guide.key),
    [
      "how-your-card-works",
      "add-pronoia-to-your-home-screen",
      "how-the-paramedic-gets-the-code",
      "make-the-card-your-lock-screen-picture",
      "how-the-quick-log-reads-a-sentence",
      "set-up-your-response-team",
      "switch-on-two-step-sign-in",
      "send-your-record-to-your-doctor",
    ],
  );
  for (const guide of HOW_TO_GUIDES) {
    assert.ok(guide.steps.length >= 4 && guide.steps.length <= 6);
    assert.ok(guide.link.href.startsWith("/app/"));
    assert.ok(guide.link.label.length > 0);
    for (const related of guide.relatedLinks ?? []) {
      assert.ok(related.href.startsWith("/") && related.label.length > 0);
    }
    assert.equal(getHowToGuide(guide.key), guide);
  }
  assert.equal(getHowToGuide("not-a-guide"), null);
});

test("the add-to-home-screen guide covers Android, iPhone and the card picture", () => {
  const guide = getHowToGuide("add-pronoia-to-your-home-screen");
  assert.ok(guide);
  const text = [guide.summary, ...guide.steps.flatMap((step) => [step.title, step.text])].join(
    " ",
  );
  assert.match(text, /Chrome/);
  assert.match(text, /Add to Home screen or Install app/);
  assert.match(text, /Safari/);
  assert.match(text, /Share/);
  assert.match(text, /Add to Home Screen/);
  assert.match(text, /lock-screen picture/);
  assert.match(text, /home-screen picture/);
  assert.equal(guide.link.href, "/app/card");
});

test("the paramedic and card guides match the current protected-card flow", () => {
  const paramedic = getHowToGuide("how-the-paramedic-gets-the-code");
  const card = getHowToGuide("how-your-card-works");
  assert.ok(paramedic);
  assert.ok(card);

  const paramedicText = [
    paramedic.summary,
    ...paramedic.steps.flatMap((step) => [step.title, step.text]),
  ].join(" ");
  assert.match(paramedicText, /Show the paramedic code/);
  assert.match(paramedicText, /3\+3/);
  assert.match(paramedicText, /30 minutes/);
  assert.match(paramedicText, /five wrong tries/);
  assert.match(paramedicText, /SAMPLE history/);
  assert.match(paramedicText, /handover report/);
  assert.match(paramedicText, /Settings > Privacy/);
  assert.match(paramedicText, /Timeline/);
  assert.match(paramedicText, /Protected/);
  assert.match(paramedicText, /first aid/);
  assert.match(paramedicText, /call button/);
  assert.match(paramedicText, /only for this emergency/);
  assert.ok(paramedic.relatedLinks?.some((link) => link.href === "/responder"));

  const cardText = [card.summary, ...card.steps.flatMap((step) => [step.title, step.text])].join(
    " ",
  );
  assert.match(cardText, /Only ticked items show/);
  assert.match(cardText, /Not answered/);
  assert.match(cardText, /Protected by default/);
  assert.match(cardText, /Open/);
  assert.match(cardText, /QR on your card opens your card page/);
  assert.match(cardText, /Edit what shows/);
  assert.ok(card.relatedLinks?.some((link) => link.href.startsWith("/app/settings/privacy")));
});

test("the doctor guide points to Mail my doc and the doctor link flow", () => {
  const doctor = getHowToGuide("send-your-record-to-your-doctor");
  assert.ok(doctor);
  const text = [doctor.summary, ...doctor.steps.flatMap((step) => [step.title, step.text])].join(
    " ",
  );
  assert.doesNotMatch(text, /later update|not switched on yet|not in this build/i);
  assert.match(text, /Mail my doc/);
  assert.match(text, /Open my email app/);
  assert.match(text, /Copy the summary/);
  assert.match(text, /Download as a file/);
  assert.match(text, /Doctor links/);
  assert.match(text, /3\+3 doctor code/);
  assert.match(text, /15 minutes/);
  assert.equal(doctor.link.href, "/app/record/mail");
  assert.ok(
    doctor.relatedLinks?.some((link) => link.href === "/app/settings/privacy#doctor-links"),
  );
  assert.ok(doctor.relatedLinks?.some((link) => link.href === "/doctor/request"));
});
