"use client";

import * as React from "react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";

/*
 * Six-digit code entry (UI-BRIEF 1.4): six boxes in two groups of three with a
 * gap between, DM Mono with plain zeros. Paste fills all six.
 */
type CodeEntryProps = {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  label: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  autoFocus?: boolean;
};

export function CodeEntry({
  value,
  onChange,
  onComplete,
  label,
  hint,
  error,
  disabled,
  autoFocus,
}: CodeEntryProps) {
  const id = React.useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
        {label}
      </label>
      <InputOTP
        id={id}
        maxLength={6}
        value={value}
        onChange={(v) => {
          const digits = v.replace(/\D/g, "").slice(0, 6);
          onChange(digits);
          if (digits.length === 6) onComplete?.(digits);
        }}
        disabled={disabled}
        autoFocus={autoFocus}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        aria-describedby={cn(hintId, errorId) || undefined}
        aria-invalid={error ? true : undefined}
        containerClassName="gap-0"
      >
        <InputOTPGroup className="gap-1.5">
          {[0, 1, 2].map((i) => (
            <CodeSlot key={i} index={i} invalid={Boolean(error)} />
          ))}
        </InputOTPGroup>
        <span aria-hidden="true" className="w-4" />
        <InputOTPGroup className="gap-1.5">
          {[3, 4, 5].map((i) => (
            <CodeSlot key={i} index={i} invalid={Boolean(error)} />
          ))}
        </InputOTPGroup>
      </InputOTP>
      {hint && !error ? (
        <p id={hintId} className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          className="flex items-start gap-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-4 shrink-0">
            <circle cx="10" cy="10" r="9" fill="var(--destructive)" />
            <path d="M10 5v6M10 14v.5" stroke="var(--emergency-foreground)" strokeWidth="2" strokeLinecap="round" />
          </svg>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function CodeSlot({ index, invalid }: { index: number; invalid: boolean }) {
  return (
    <InputOTPSlot
      index={index}
      className={cn(
        "size-auto h-14 w-12 rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] font-[family-name:var(--fm)] text-[length:var(--t-card)] font-medium text-[var(--primary)] first:rounded-[var(--r-btn)] first:border-[1.5px] last:rounded-[var(--r-btn)] [font-feature-settings:'tnum'_1] data-[active=true]:border-2 data-[active=true]:border-[var(--text)] data-[active=true]:ring-0",
        invalid && "border-2 border-[var(--destructive)]",
      )}
    />
  );
}
