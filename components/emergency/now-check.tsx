"use client";

import * as React from "react";
import {
  ANSWER_LABELS,
  FIRST_AID_ANSWERS,
  type FirstAidAnswer,
  type FirstAidAnswers,
  type FirstAidQuestionId,
} from "@/engine/first-aid";
import { firstAidQuestionText, type WhoIsHurt } from "@/engine/wording";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const bigButton = `flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
const outlineButton = `${bigButton} border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[var(--primary)]`;

const QUESTION_IDS: readonly FirstAidQuestionId[] = ["awake", "breathing", "bleeding"];

export function NowCheck({
  who,
  onCancel,
  onComplete,
}: {
  who: WhoIsHurt;
  onCancel: () => void;
  onComplete: (answers: FirstAidAnswers) => void;
}) {
  const [index, setIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<FirstAidAnswers>({});
  const questionId = QUESTION_IDS[Math.min(index, QUESTION_IDS.length - 1)];
  const question = firstAidQuestionText(questionId, who);

  const answer = (value: FirstAidAnswer) => {
    const next = { ...answers, [questionId]: value };
    setAnswers(next);
    if (index < QUESTION_IDS.length - 1) setIndex(index + 1);
    else onComplete(next);
  };

  const back = () => {
    if (index > 0) setIndex(index - 1);
    else onCancel();
  };

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-[color-mix(in_srgb,var(--text)_45%,transparent)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <section
        aria-labelledby="nowCheckHeading"
        className="w-full max-w-[560px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
          Question {index + 1} of {QUESTION_IDS.length}
        </p>
        <h2 id="nowCheckHeading" className="mt-2 text-[length:var(--t-section)]">
          {question}
        </h2>
        <div className="mt-4 grid gap-3">
          {FIRST_AID_ANSWERS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => answer(value)}
              className={outlineButton}
            >
              {ANSWER_LABELS[value]}
            </button>
          ))}
          <button type="button" onClick={back} className={outlineButton}>
            Back
          </button>
        </div>
      </section>
    </div>
  );
}
