"use client";

import * as React from "react";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import {
  buildMailto,
  isValidEmail,
  normaliseEmail,
  SUMMARY_FILE_NAME,
} from "@/engine/mail";
import { cn } from "@/lib/utils";

const CARD =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";
const LABEL = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const FIELD =
  "min-h-12 w-full min-w-0 rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3.5 text-[length:var(--base)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]";
const PRIMARY_BTN =
  "inline-flex min-h-11 items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const OUTLINE_BTN =
  "inline-flex min-h-11 items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--primary)] bg-transparent px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--sea-tint)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

export type DoctorChoice = {
  id: string;
  name: string;
  note: string | null;
};

export function MailDoc({
  summary,
  ownerName,
  doctors,
}: {
  summary: string;
  ownerName: string;
  doctors: DoctorChoice[];
}) {
  const [selectedDoctorId, setSelectedDoctorId] = React.useState(doctors[0]?.id ?? "");
  const [doctorName, setDoctorName] = React.useState(doctors[0]?.name ?? "");
  const [email, setEmail] = React.useState("");
  const [notice, setNotice] = React.useState<{
    kind: "saved" | "error";
    message: string;
  } | null>(null);

  const cleanEmail = normaliseEmail(email);
  const emailOk = isValidEmail(cleanEmail);
  const mailto = React.useMemo(
    () => buildMailto({ to: cleanEmail, ownerName, summary }),
    [cleanEmail, ownerName, summary],
  );

  const changeDoctor = (id: string) => {
    setSelectedDoctorId(id);
    const doctor = doctors.find((item) => item.id === id);
    setDoctorName(doctor?.name ?? "");
    setNotice(null);
  };

  const openMail = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!doctorName.trim()) {
      event.preventDefault();
      setNotice({ kind: "error", message: "Add the doctor's name." });
      return;
    }
    if (!emailOk) {
      event.preventDefault();
      setNotice({ kind: "error", message: "Add a valid email address." });
      return;
    }
    if (!mailto) {
      event.preventDefault();
      setNotice({ kind: "error", message: "That email address didn't work. Check it and try again." });
      return;
    }
    setNotice(null);
  };

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setNotice({ kind: "saved", message: "Summary copied." });
    } catch {
      setNotice({ kind: "error", message: "Could not copy. Download the file instead." });
    }
  };

  const downloadSummary = () => {
    const blob = new Blob([summary], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = SUMMARY_FILE_NAME;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setNotice({ kind: "saved", message: "Summary downloaded." });
  };

  return (
    <div className="grid gap-4 sm:gap-5">
      <section className={CARD} aria-labelledby="mailDoctorH">
        <h2 id="mailDoctorH" className="text-[length:var(--t-card)]">
          Doctor
        </h2>
        <p className="mt-1 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          Choose a doctor from your response team, or type a name and email address.
        </p>

        <div className="mt-3 grid gap-3">
          {doctors.length > 0 ? (
            <div className="grid gap-1.5">
              <label htmlFor="mailDoctorChoice" className={LABEL}>
                Choose from your response team
              </label>
              <select
                id="mailDoctorChoice"
                value={selectedDoctorId}
                onChange={(event) => changeDoctor(event.target.value)}
                className={FIELD}
              >
                <option value="">Type a name and email</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.name}
                    {doctor.note ? ` · ${doctor.note}` : ""}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
              No doctor in your response team yet.{" "}
              <Link
                href="/app/settings/emergency#response-team"
                className="font-bold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                Add your doctor in Settings
              </Link>
              .
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label htmlFor="mailDoctorName" className={LABEL}>
                Doctor&apos;s name
              </label>
              <input
                id="mailDoctorName"
                value={doctorName}
                maxLength={120}
                autoComplete="name"
                onChange={(event) => {
                  setDoctorName(event.target.value);
                  setNotice(null);
                }}
                className={FIELD}
              />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="mailDoctorEmail" className={LABEL}>
                Email address
              </label>
              <input
                id="mailDoctorEmail"
                type="email"
                inputMode="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                aria-invalid={email.length > 0 && !emailOk ? true : undefined}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setNotice(null);
                }}
                className={cn(FIELD, email.length > 0 && !emailOk && "border-2 border-[var(--destructive)]")}
              />
            </div>
          </div>
        </div>
      </section>

      <section className={CARD} aria-labelledby="mailSummaryH">
        <h2 id="mailSummaryH" className="text-[length:var(--t-card)]">
          What is sent
        </h2>
        <p className="mt-1 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          Only what is shown is sent. Nothing is sent automatically.
        </p>
        <pre
          aria-label="Summary preview"
          className="mt-3 max-h-[420px] overflow-auto rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3 font-[family-name:var(--fb)] text-[length:var(--t-small)] leading-[1.5] break-words whitespace-pre-wrap text-[var(--primary)]"
        >
          {summary}
        </pre>
      </section>

      <section className={CARD} aria-labelledby="mailActionsH">
        <h2 id="mailActionsH" className="text-[length:var(--t-card)]">
          Send it yourself
        </h2>
        <p className="mt-1 text-[length:var(--t-small)] leading-[1.5] text-[var(--primary)]">
          Pronoia opens your email app; you press Send there. Nothing is sent by Pronoia.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={mailto?.url ?? "#"}
            onClick={openMail}
            className={PRIMARY_BTN}
          >
            Open my email app
          </a>
          <button type="button" onClick={() => void copySummary()} className={OUTLINE_BTN}>
            Copy the summary
          </button>
          <button type="button" onClick={downloadSummary} className={OUTLINE_BTN}>
            Download as a file
          </button>
        </div>

        <p className="mt-3 text-[length:var(--t-small)] leading-[1.45] text-[var(--muted-foreground)]">
          On a phone with no email app, this button may do nothing. Use Copy the summary or
          Download as a file instead.
        </p>

        {notice ? (
          <Notice
            kind={notice.kind === "error" ? "error" : "saved"}
            className="mt-3"
            role={notice.kind === "error" ? "alert" : "status"}
          >
            {notice.message}
          </Notice>
        ) : null}
      </section>
    </div>
  );
}
