"use client";

import * as React from "react";
import { sendDoctorRequest } from "@/app/doctor/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

const LABEL = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const FIELD =
  "min-h-12 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3.5 text-[length:var(--base)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]";

export function DoctorRequestForm({
  ownerToken = null,
  sample = false,
}: {
  ownerToken?: string | null;
  sample?: boolean;
}) {
  const [doctorName, setDoctorName] = React.useState("");
  const [clinic, setClinic] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [ownerCode, setOwnerCode] = React.useState(ownerToken ?? "");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const name = doctorName.trim();
    const cleanEmail = email.trim();
    if (!name) {
      setError("Add your name.");
      return;
    }
    if (!cleanEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      setError("Add a valid email.");
      return;
    }
    const token = ownerToken ?? (ownerCode.trim() || null);
    if (sample) {
      setSent(true);
      return;
    }
    setBusy(true);
    try {
      const result = await sendDoctorRequest({
        doctorName: name,
        clinic: clinic.trim(),
        email: cleanEmail,
        message: message.trim(),
        ownerToken: token,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSent(true);
    } catch {
      setError("Your request wasn't sent. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <section className="mx-auto w-full max-w-[640px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5">
        {sample ? (
          <div className="mb-4 rounded-[var(--r-btn)] bg-[var(--leaf-tint)] px-4 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
            Sample preview. This is invented data, not a real person.
          </div>
        ) : null}
        <h1 className="text-[length:var(--t-section)] leading-tight">Your request was sent.</h1>
        <p className="mt-3 text-[var(--muted-foreground)]">The owner will decide.</p>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-[640px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5">
      {sample ? (
        <div className="mb-4 rounded-[var(--r-btn)] bg-[var(--leaf-tint)] px-4 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
          Sample preview. This is invented data, not a real person.
        </div>
      ) : null}
      <h1 className="text-[length:var(--t-section)] leading-tight">Ask for a record</h1>
      <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
        This asks the owner for their record. The owner decides whether to share it. This page
        never shows health data.
      </p>

      <form onSubmit={(event) => void submit(event)} className="mt-4 grid gap-4">
        {!ownerToken ? (
          <div className="grid gap-1.5">
            <label htmlFor="ownerCode" className={LABEL}>
              Owner link code
            </label>
            <input
              id="ownerCode"
              value={ownerCode}
              onChange={(event) => setOwnerCode(event.target.value)}
              className={FIELD}
              autoComplete="off"
            />
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Paste the code from the owner&apos;s link.
            </p>
          </div>
        ) : null}

        <div className="grid gap-1.5">
          <label htmlFor="doctorName" className={LABEL}>
            Doctor name
          </label>
          <input
            id="doctorName"
            value={doctorName}
            onChange={(event) => setDoctorName(event.target.value)}
            maxLength={120}
            className={FIELD}
            autoComplete="name"
            required
          />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="doctorClinic" className={LABEL}>
            Clinic
          </label>
          <input
            id="doctorClinic"
            value={clinic}
            onChange={(event) => setClinic(event.target.value)}
            maxLength={160}
            className={FIELD}
            autoComplete="organization"
          />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="doctorEmail" className={LABEL}>
            Email
          </label>
          <input
            id="doctorEmail"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={254}
            className={FIELD}
            autoComplete="email"
            required
          />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="doctorMessage" className={LABEL}>
            Message
          </label>
          <textarea
            id="doctorMessage"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={2000}
            rows={4}
            className={`${FIELD} py-3`}
          />
        </div>

        {error ? (
          <Notice kind="error" role="alert">
            {error}
          </Notice>
        ) : null}

        <div>
          <Button type="submit" disabled={busy}>
            {busy ? "Sending..." : "Send request"}
          </Button>
        </div>
      </form>
    </section>
  );
}
