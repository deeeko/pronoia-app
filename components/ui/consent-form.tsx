"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { agreeToConsent } from "@/app/consent/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

function AgreeButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full flex-1">
      {pending ? "Saving…" : "I agree"}
    </Button>
  );
}

const AGE_MESSAGE = "Please tick the box to confirm you are 18 or older.";

export function ConsentForm({ ageError = false }: { ageError?: boolean }) {
  const [adult, setAdult] = React.useState(false);
  const [error, setError] = React.useState<string | null>(ageError ? AGE_MESSAGE : null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (!adult) {
      event.preventDefault();
      setError(AGE_MESSAGE);
      return;
    }
    setError(null);
  };

  return (
    <form action={agreeToConsent} onSubmit={handleSubmit} className="grid w-full gap-3">
      <label
        htmlFor="consent-adult"
        className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] p-3 text-left"
      >
        <input
          id="consent-adult"
          name="adult"
          type="checkbox"
          checked={adult}
          onChange={(event) => {
            setAdult(event.target.checked);
            if (event.target.checked) setError(null);
          }}
          className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
        />
        <span className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
          I am 18 or older
        </span>
      </label>
      {error ? (
        <Notice kind="error" role="alert">
          {error}
        </Notice>
      ) : null}
      <AgreeButton />
    </form>
  );
}
