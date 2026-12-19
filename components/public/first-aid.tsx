"use client";

import * as React from "react";
import { Phone } from "lucide-react";
import {
  ANSWER_LABELS,
  FIRST_AID_ANSWERS,
  FIRST_AID_CALL_NOTE,
  FIRST_AID_QUESTIONS,
  chooseFirstAidOutcome,
  type FirstAidAnswer,
  type FirstAidAnswers,
} from "@/engine/first-aid";

export function CallBar({ callNumber }: { callNumber: string }) {
  return (
    <aside className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)] px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
      <div className="mx-auto w-full max-w-[640px]">
        <a
          className="flex min-h-16 w-full items-center justify-center gap-2.5 rounded-[var(--r-btn)] bg-[var(--emergency)] px-6 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          href={`tel:${callNumber}`}
        >
          <Phone aria-hidden="true" className="size-6" />
          Call {callNumber}
        </a>
      </div>
    </aside>
  );
}

type Stage = "questions" | "steps" | "done";

export function FirstAidFlow({ className }: { className?: string }) {
  const [answers, setAnswers] = React.useState<FirstAidAnswers>({});
  const [questionIndex, setQuestionIndex] = React.useState(0);
  const [stage, setStage] = React.useState<Stage>("questions");
  const [stepIndex, setStepIndex] = React.useState(0);

  const outcome = React.useMemo(() => chooseFirstAidOutcome(answers), [answers]);
  const question = FIRST_AID_QUESTIONS[questionIndex];

  const answerQuestion = (answer: FirstAidAnswer) => {
    setAnswers((prev) => ({ ...prev, [question.id]: answer }));
    if (questionIndex < FIRST_AID_QUESTIONS.length - 1) {
      setQuestionIndex(questionIndex + 1);
    } else {
      setStepIndex(0);
      setStage("steps");
    }
  };

  const backFromQuestion = () => {
    if (questionIndex > 0) setQuestionIndex(questionIndex - 1);
  };

  const backFromStep = () => {
    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
    } else {
      setStage("questions");
      setQuestionIndex(FIRST_AID_QUESTIONS.length - 1);
    }
  };

  const nextStep = () => {
    if (stepIndex < outcome.steps.length - 1) setStepIndex(stepIndex + 1);
    else setStage("done");
  };

  const restart = () => {
    setAnswers({});
    setQuestionIndex(0);
    setStepIndex(0);
    setStage("questions");
  };

  if (stage === "done") {
    return (
      <section
        aria-labelledby="firstAidDone"
        className={
          "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 " +
          (className ?? "")
        }
      >
        <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
          First aid steps finished
        </p>
        <h2 id="firstAidDone" className="mt-2 text-[length:var(--t-section)]">
          {outcome.title}
        </h2>
        <p className="mt-3 font-bold">Keep the call on speaker. {FIRST_AID_CALL_NOTE}</p>
        <button
          type="button"
          onClick={restart}
          className="mt-4 inline-flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
        >
          Start again
        </button>
      </section>
    );
  }

  if (stage === "steps") {
    return (
      <section
        aria-labelledby="firstAidStep"
        className={
          "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 " +
          (className ?? "")
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
            Step {stepIndex + 1} of {outcome.steps.length}
          </p>
          <span className="rounded-[6px] bg-[var(--red-tint)] px-2 py-1 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
            {outcome.title}
          </span>
        </div>
        <h2 id="firstAidStep" className="mt-3 text-[length:var(--t-card)] leading-snug">
          {outcome.steps[stepIndex]}
        </h2>
        {outcome.note ? (
          <p className="mt-3 rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]">
            {outcome.note}
          </p>
        ) : null}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={backFromStep}
            className="flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          >
            Back
          </button>
          <button
            type="button"
            onClick={nextStep}
            className="flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] bg-[var(--text)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          >
            Next
          </button>
        </div>
        <p className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          {FIRST_AID_CALL_NOTE}
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="firstAidQuestion"
      className={
        "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 " +
        (className ?? "")
      }
    >
      <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
        Question {questionIndex + 1} of {FIRST_AID_QUESTIONS.length}
      </p>
      <h2 id="firstAidQuestion" className="mt-2 text-[length:var(--t-section)]">
        {question.question}
      </h2>
      <div className="mt-4 grid gap-3">
        {FIRST_AID_ANSWERS.map((answer) => (
          <button
            key={answer}
            type="button"
            onClick={() => answerQuestion(answer)}
            className="flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          >
            {ANSWER_LABELS[answer]}
          </button>
        ))}
      </div>
      {questionIndex > 0 ? (
        <button
          type="button"
          onClick={backFromQuestion}
          className="mt-4 inline-flex min-h-12 items-center px-1 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline underline-offset-4"
        >
          Back
        </button>
      ) : null}
    </section>
  );
}
