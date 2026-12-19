"use client";

import * as React from "react";
import Link from "next/link";
import { CodeEntry } from "@/components/ui/code-entry";
import {
  buildDoctorHandoverHtml,
  doctorRecordToHandoverInput,
  formatDoctorCode,
  normaliseDoctorCode,
  type DoctorRecord,
} from "@/engine/doctor";
import { buildHandover, HANDOVER_NOT_ANSWERED } from "@/engine/handover";
import { redeemDoctorCode } from "@/app/doctor/actions";
import { packByCode } from "@/lib/regions";

export type DoctorViewPhase = "entry" | "summary" | "locked" | "expired" | "used";

const MONO_LABELS = new Set(["Date of birth", "Age", "Printed", "Height", "Weight", "Waist"]);
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

function sampleRequestHref(token: string): string {
  return `/doctor/request${token ? `?owner=${encodeURIComponent(token)}` : ""}`;
}

function DoctorStateCard({
  title,
  body,
  token,
  sample,
}: {
  title: string;
  body: string;
  token: string;
  sample: boolean;
}) {
  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-4">
      {sample ? (
        <div className="rounded-[var(--r-btn)] bg-[var(--leaf-tint)] px-4 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
          Sample preview. This is invented data, not a real person.
        </div>
      ) : null}
      <section className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5">
        <h1 className="text-[length:var(--t-section)] leading-tight">{title}</h1>
        <p className="mt-3 text-[var(--muted-foreground)]">{body}</p>
        <div className="mt-5">
          <Link
            href={sampleRequestHref(token)}
            className={`flex min-h-12 w-full items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`}
          >
            Ask the owner for a new link
          </Link>
        </div>
      </section>
    </div>
  );
}

export function DoctorView({
  token,
  initialPhase = "entry",
  sample = false,
  sampleRecord,
}: {
  token: string;
  initialPhase?: DoctorViewPhase;
  sample?: boolean;
  sampleRecord?: DoctorRecord;
}) {
  const [phase, setPhase] = React.useState<DoctorViewPhase>(initialPhase);
  const [record, setRecord] = React.useState<DoctorRecord | null>(
    initialPhase === "summary" && sampleRecord ? sampleRecord : null,
  );
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);
  const timeZone = mounted ? undefined : "UTC";

  const model = React.useMemo(() => {
    if (!record) return null;
    const pack = packByCode(record.country ?? "");
    return buildHandover(
      doctorRecordToHandoverInput(record, {
        localNumber: pack.numbers.main,
        handoverFormat: pack.handover,
        printedAt: record.printed_at,
        timeZone: timeZone ?? "UTC",
      }),
    );
  }, [record, timeZone]);

  const submit = async (value: string) => {
    const clean = normaliseDoctorCode(value);
    if (clean.length !== 6) {
      setError("Enter all six digits.");
      return;
    }
    setError(null);

    if (sample) {
      if (clean === "482913" && sampleRecord) {
        setRecord(sampleRecord);
        setPhase("summary");
        return;
      }
      setError("That code is not right. 4 tries left.");
      return;
    }

    setBusy(true);
    try {
      const result = await redeemDoctorCode(token, clean);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.status === "ok") {
        setRecord(result.record);
        setPhase("summary");
        return;
      }
      if (result.status === "wrong") {
        setError(
          result.remaining === 1
            ? "That code is not right. 1 try left."
            : `That code is not right. ${result.remaining} tries left.`,
        );
        return;
      }
      setRecord(null);
      setPhase(result.status);
    } catch {
      setError("The code couldn't be checked. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const lockAgain = () => {
    setRecord(null);
    setCode("");
    setError(null);
    setPhase("entry");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const downloadHandover = () => {
    if (!model) return;
    const html = buildDoctorHandoverHtml(model);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pronoia-handover-${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (phase === "locked") {
    return (
      <DoctorStateCard
        title="This link is locked."
        body="Too many wrong codes were tried. Ask the owner to make a new doctor link."
        token={token}
        sample={sample}
      />
    );
  }

  if (phase === "expired") {
    return (
      <DoctorStateCard
        title="This link is no longer active."
        body="It has expired or was cancelled. Ask the owner for a new link."
        token={token}
        sample={sample}
      />
    );
  }

  if (phase === "used") {
    return (
      <DoctorStateCard
        title="This link was already used."
        body="Ask the owner to make a new doctor link."
        token={token}
        sample={sample}
      />
    );
  }

  if (phase === "summary" && model) {
    return (
      <div className="mx-auto grid w-full max-w-[820px] gap-4">
        {sample ? (
          <div className="rounded-[var(--r-btn)] bg-[var(--leaf-tint)] px-4 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
            Sample preview. This is invented data, not a real person.
          </div>
        ) : null}

        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={lockAgain}
            className={`inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] ${focusRing}`}
          >
            Lock again
          </button>
          <button
            type="button"
            onClick={downloadHandover}
            className={`inline-flex min-h-12 items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`}
          >
            Download handover
          </button>
        </div>

        <article
          aria-labelledby="doctorSummaryTitle"
          className="handover-sheet rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--primary)] sm:p-8"
        >
          <header className="border-b-2 border-[var(--text)] pb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold tracking-wide text-[var(--muted-foreground)] uppercase">
                  Pronoia
                </p>
                <h1
                  id="doctorSummaryTitle"
                  className="mt-1 font-[family-name:var(--fh)] text-[length:var(--t-section)] leading-tight font-extrabold"
                >
                  {model.title}
                </h1>
              </div>
              <div className="text-right">
                <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
                  In an emergency call
                </p>
                <p className="num mt-1 font-[family-name:var(--fm)] text-[length:var(--t-title)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums">
                  {model.localNumber}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold">
                {model.identity.name}
              </p>
              <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                Printed <span className="num">{model.printedAt}</span>
              </p>
            </div>
          </header>

          <div className="mt-4 grid gap-4">
            {model.sections.map((section) => (
              <section key={section.key} aria-labelledby={`doctor-${section.key}`}>
                <h2
                  id={`doctor-${section.key}`}
                  className="border-b border-[var(--border)] pb-1 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold"
                >
                  {section.title}
                </h2>
                <dl className="mt-1">
                  {section.rows.map((row) => {
                    const mono = MONO_LABELS.has(row.label);
                    return (
                      <div
                        key={row.label}
                        className="grid grid-cols-[minmax(96px,30%)_minmax(0,1fr)] gap-x-3 border-b border-[var(--border)] py-1.5 last:border-b-0"
                      >
                        <dt className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
                          {row.label}
                        </dt>
                        <dd
                          className={
                            mono
                              ? "num break-words font-[family-name:var(--fm)] font-medium [font-feature-settings:'tnum'_1] tabular-nums"
                              : "break-words font-bold"
                          }
                        >
                          {row.value === HANDOVER_NOT_ANSWERED ? (
                            <span className="font-semibold text-[var(--muted-foreground)] italic">
                              Not answered
                            </span>
                          ) : (
                            row.value
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </section>
            ))}
          </div>

          <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[var(--text)] pt-3">
            <p className="text-[length:var(--t-small)] font-bold">{model.disclaimer}</p>
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Pronoia doctor summary
            </p>
          </footer>
        </article>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-4">
      {sample ? (
        <div className="rounded-[var(--r-btn)] bg-[var(--leaf-tint)] px-4 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
          Sample preview. This is invented data, not a real person.
        </div>
      ) : null}
      <section className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5">
        <h1 className="text-[length:var(--t-section)] leading-tight">Doctor access</h1>
        <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Enter the 3+3 code the owner gave you. It works once for 15 minutes.
        </p>
        <div className="mt-4">
          <CodeEntry
            value={code}
            onChange={(value) => {
              setCode(value);
              if (error) setError(null);
            }}
            onComplete={(value) => void submit(value)}
            label="Doctor code"
            hint="Six digits, shown as 3+3."
            disabled={busy}
            autoFocus
          />
        </div>
        {sample ? (
          <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Sample code: {formatDoctorCode("482913")}
          </p>
        ) : null}
        {error ? (
          <p
            role="alert"
            className="mt-3 text-[length:var(--t-small)] font-bold text-[var(--primary)]"
          >
            {error}
          </p>
        ) : null}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => void submit(code)}
            disabled={busy || code.length !== 6}
            className={`flex min-h-12 w-full items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 ${focusRing}`}
          >
            {busy ? "Checking..." : "Open summary"}
          </button>
        </div>
      </section>
    </div>
  );
}
