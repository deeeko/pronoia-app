"use client";

import * as React from "react";
import { redeemResponderCode } from "@/app/responder/actions";
import { CodeEntry } from "@/components/ui/code-entry";
import { DataRow, NotAnswered } from "@/components/ui/data-row";
import { ProfilePhotoAvatar } from "@/components/ui/profile-photo-picker";
import { Tag } from "@/components/ui/tag";
import { UrgencyBadge } from "@/components/ui/urgency-badge";
import type { EmergencyUrgencyLevel } from "@/engine/emergency";
import {
  buildHandoverHtml,
  isResponderCardToken,
  normaliseResponderCode,
  type ResponderAllergy,
  type ResponderCondition,
  type ResponderDevice,
  type ResponderIncident,
  type ResponderMedication,
  type ResponderRecord,
  type ResponderTimelineEvent,
} from "@/engine/responder";
import { bloodGroupLabel } from "@/lib/essentials";
import { packByCode } from "@/lib/regions";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const bigButton = `flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
const primaryButton = `${bigButton} bg-[var(--primary)] text-[var(--surface)] disabled:pointer-events-none disabled:opacity-50`;
const outlineButton = `${bigButton} border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[var(--primary)]`;
const sectionClass =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";

function parseUrgency(value: string | null | undefined): EmergencyUrgencyLevel | null {
  if (value === "dire" || value === "urgent" || value === "soon" || value === "self-care") {
    return value;
  }
  return null;
}

function displayText(value: string | null | undefined): React.ReactNode {
  const text = value?.trim();
  return text ? text : <NotAnswered />;
}

function formatDateOnly(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDateTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  });
}

function sexLabel(value: string | null | undefined): React.ReactNode {
  if (!value || value === "not_answered") return <NotAnswered />;
  if (value === "female") return "Female";
  if (value === "male") return "Male";
  if (value === "intersex") return "Intersex";
  if (value === "prefer_not_to_say") return "Prefer not to say";
  return value;
}

function bloodGroupText(value: string | null | undefined): React.ReactNode {
  if (!value || value === "not_answered") return <NotAnswered />;
  if (value === "not_known") return "Not known";
  return bloodGroupLabel(value);
}

function pregnancyText(value: string | null | undefined): React.ReactNode {
  if (value === "yes") return "Yes";
  if (value === "no") return "No";
  return <NotAnswered />;
}

function summaryList<T>(
  status: string | null | undefined,
  items: readonly T[],
  format: (item: T) => string,
  noneLabel = "None",
): React.ReactNode {
  if (status === "none") return noneLabel;
  if (items.length === 0) return <NotAnswered />;
  return items.map(format).join("; ");
}

function InfoBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-[var(--border)] py-2.5 last:border-b-0">
      <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
        {label}
      </p>
      <div className="mt-1 font-bold text-[var(--primary)]">{children}</div>
    </div>
  );
}

function StatusList<T>({
  status,
  items,
  render,
}: {
  status: string | null | undefined;
  items: readonly T[];
  render: (item: T) => React.ReactNode;
}) {
  if (status === "none") return <p className="mt-2 font-bold">None</p>;
  if (items.length === 0) {
    return (
      <p className="mt-2">
        <NotAnswered />
      </p>
    );
  }
  return (
    <ul className="mt-2 grid gap-2">
      {items.map((item, index) => (
        <li
          key={index}
          className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3"
        >
          {render(item)}
        </li>
      ))}
    </ul>
  );
}

function IncidentCard({
  incident,
  sample,
}: {
  incident: ResponderIncident;
  sample: boolean;
}) {
  const level = parseUrgency(incident.urgency);
  const what = incident.what?.trim() || "Opened with a code";
  return (
    <section aria-labelledby="incidentHeading" className={sectionClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 id="incidentHeading" className="text-[length:var(--t-section)]">
          Responder
        </h1>
        {sample ? (
          <Tag tone="plain" className="border border-[var(--border)]">
            Sample
          </Tag>
        ) : null}
      </div>
      <div className="mt-4 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4">
        <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
          The incident
        </p>
        <div className="mt-2">
          {level ? (
            <UrgencyBadge level={level} />
          ) : (
            <p className="font-bold">Urgency not passed.</p>
          )}
        </div>
        {incident.reason?.trim() ? (
          <p className="mt-2 font-bold">{incident.reason.trim()}</p>
        ) : null}
        <p className="mt-3 text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
          What happened
        </p>
        <p className="mt-1 font-bold">{what}</p>
      </div>
    </section>
  );
}

function RecordView({
  record,
  incident,
  sample,
  timeZone,
  onLock,
}: {
  record: ResponderRecord;
  incident: ResponderIncident;
  sample: boolean;
  timeZone?: string;
  onLock: () => void;
}) {
  const pack = packByCode(record.identity.country ?? "");

  const downloadHandover = () => {
    const html = buildHandoverHtml(record, pack.handover, new Date(), incident);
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

  const name = record.identity.full_name?.trim() || "This person";

  return (
    <div className="grid gap-4">
      {sample ? (
        <div className="rounded-[var(--r-btn)] bg-[var(--leaf-tint)] px-4 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
          Sample preview. This is invented data, not a real person.
        </div>
      ) : null}

      <section className={sectionClass} aria-labelledby="recordHeading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
              Responder record
            </p>
            <h1 id="recordHeading" className="mt-1 text-[length:var(--t-section)]">
              {name}
            </h1>
            <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Handover format: {pack.handover}
            </p>
          </div>
          {sample ? (
            <Tag tone="plain" className="border border-[var(--border)]">
              Sample
            </Tag>
          ) : null}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={downloadHandover} className={primaryButton}>
            Download handover
          </button>
          <button type="button" onClick={onLock} className={outlineButton}>
            Lock again
          </button>
        </div>
      </section>

      <section className={sectionClass} aria-labelledby="identityHeading">
        <h2 id="identityHeading" className="text-[length:var(--t-card)]">
          Identity
        </h2>
        {record.identity.photo_url ? (
          <div className="mt-3">
            <ProfilePhotoAvatar
              photoUrl={record.identity.photo_url}
              name={record.identity.full_name}
              alt="Profile photo"
              size="md"
            />
          </div>
        ) : null}
        <div className="mt-2">
          <DataRow label="Name">{displayText(record.identity.full_name)}</DataRow>
          <DataRow label="Date of birth" mono>
            {formatDateOnly(record.identity.date_of_birth) ?? <NotAnswered />}
          </DataRow>
          <DataRow label="Sex">{sexLabel(record.identity.sex)}</DataRow>
          <DataRow label="Country">{displayText(record.identity.country)}</DataRow>
          <DataRow label="Emergency card">
            {record.card.active
              ? `Active${record.card.created_at ? `, made ${formatDateOnly(record.card.created_at)}` : ""}`
              : "Not active"}
          </DataRow>
        </div>
      </section>

      <section className={sectionClass} aria-labelledby="essentialsHeading">
        <h2 id="essentialsHeading" className="text-[length:var(--t-card)]">
          Essentials
        </h2>
        <div className="mt-2">
          <DataRow label="Blood group">{bloodGroupText(record.blood_group)}</DataRow>
          <DataRow label="Pregnancy">{pregnancyText(record.pregnancy)}</DataRow>
        </div>
      </section>

      <section className={sectionClass} aria-labelledby="allergiesHeading">
        <h2 id="allergiesHeading" className="text-[length:var(--t-card)]">
          Allergies
        </h2>
        <StatusList
          status={record.allergies_status}
          items={record.allergies}
          render={(item: ResponderAllergy) => (
            <>
              <p className="font-bold">{item.substance}</p>
              <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                Severity: {displayText(item.severity)} · Reaction: {displayText(item.reaction)}
              </p>
            </>
          )}
        />
      </section>

      <section className={sectionClass} aria-labelledby="medicinesHeading">
        <h2 id="medicinesHeading" className="text-[length:var(--t-card)]">
          Medicines
        </h2>
        <StatusList
          status={record.medications_status}
          items={record.medications}
          render={(item: ResponderMedication) => (
            <>
              <p className="font-bold">{item.generic_name}</p>
              <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                Dose: {displayText(item.dose)} · Frequency: {displayText(item.frequency)}
                {item.as_needed ? " · As needed" : ""}
              </p>
            </>
          )}
        />
      </section>

      <section className={sectionClass} aria-labelledby="conditionsHeading">
        <h2 id="conditionsHeading" className="text-[length:var(--t-card)]">
          Conditions
        </h2>
        <StatusList
          status={record.conditions_status}
          items={record.conditions}
          render={(item: ResponderCondition) => (
            <>
              <p className="font-bold">{item.name}</p>
              <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                {item.kind === "past" ? "Past" : "Current"}
                {item.since ? ` · since ${formatDateOnly(item.since)}` : ""}
              </p>
            </>
          )}
        />
      </section>

      <section className={sectionClass} aria-labelledby="devicesHeading">
        <h2 id="devicesHeading" className="text-[length:var(--t-card)]">
          Devices
        </h2>
        <StatusList
          status={record.devices_status}
          items={record.devices}
          render={(item: ResponderDevice) => (
            <>
              <p className="font-bold">{item.kind}</p>
              {item.since ? (
                <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  Since {formatDateOnly(item.since)}
                </p>
              ) : null}
            </>
          )}
        />
      </section>

      <section className={sectionClass} aria-labelledby="bodyHeading">
        <h2 id="bodyHeading" className="text-[length:var(--t-card)]">
          Body
        </h2>
        <div className="mt-2">
          <DataRow label="Height" mono>
            {record.body.height_cm !== null ? `${record.body.height_cm} cm` : <NotAnswered />}
          </DataRow>
          <DataRow label="Weight" mono>
            {record.body.weight_kg !== null ? `${record.body.weight_kg} kg` : <NotAnswered />}
          </DataRow>
          <DataRow label="Waist" mono>
            {record.body.waist_cm !== null ? `${record.body.waist_cm} cm` : <NotAnswered />}
          </DataRow>
        </div>
      </section>

      <section className={sectionClass} aria-labelledby="sampleHeading">
        <h2 id="sampleHeading" className="text-[length:var(--t-card)]">
          SAMPLE history
        </h2>
        <div className="mt-2">
          <InfoBlock label="Signs and symptoms">
            {displayText(record.sample.signs_and_symptoms || incident.what || null)}
          </InfoBlock>
          <InfoBlock label="Allergies">
            {summaryList(record.allergies_status, record.sample.allergies, (item) => {
              const severity = item.severity?.trim() || "unknown severity";
              const reaction = item.reaction?.trim() ? `, ${item.reaction.trim()}` : "";
              return `${item.substance} (${severity}${reaction})`;
            })}
          </InfoBlock>
          <InfoBlock label="Medicines">
            {summaryList(record.medications_status, record.sample.medications, (item) => {
              const dose = item.dose?.trim() ? ` ${item.dose.trim()}` : "";
              const frequency = item.frequency?.trim() ? `, ${item.frequency.trim()}` : "";
              return `${item.generic_name}${dose}${frequency}`;
            })}
          </InfoBlock>
          <InfoBlock label="Past history">
            {summaryList(record.conditions_status, record.sample.past_history, (item) => item.name)}
          </InfoBlock>
          <InfoBlock label="Last meal">
            {record.sample.last_meal ? (
              <>
                {record.sample.last_meal.description}{" "}
                <span className="num text-[length:var(--t-small)] font-medium text-[var(--muted-foreground)]">
                  · {formatDateTime(record.sample.last_meal.at, timeZone)}
                </span>
              </>
            ) : (
              <NotAnswered />
            )}
          </InfoBlock>
          <InfoBlock label="Events">
            {record.sample.events.length === 0 ? (
              <NotAnswered />
            ) : (
              <ul className="grid gap-1">
                {record.sample.events.map((event: ResponderTimelineEvent, index: number) => (
                  <li key={`${event.at}-${index}`} className="text-[length:var(--t-small)]">
                    <span className="num font-medium">
                      {formatDateTime(event.at, timeZone)}
                    </span>{" "}
                    · {event.summary?.trim() || event.kind}
                  </li>
                ))}
              </ul>
            )}
          </InfoBlock>
        </div>
      </section>

      <section className={sectionClass} aria-labelledby="contactsHeading">
        <h2 id="contactsHeading" className="text-[length:var(--t-card)]">
          Contacts
        </h2>
        {record.contacts.length === 0 ? (
          <p className="mt-2">
            <NotAnswered />
          </p>
        ) : (
          <ul className="mt-2 grid gap-2">
            {record.contacts.map((contact, index) => (
              <li
                key={`${contact.phone}-${index}`}
                className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3"
              >
                <p className="font-bold">{contact.first_name}</p>
                <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  {contact.relationship?.trim() || contact.kind?.trim() || "Contact"}
                </p>
                <a
                  href={`tel:${contact.phone}`}
                  className="num mt-1 inline-flex min-h-11 items-center font-medium text-[var(--primary)] underline underline-offset-4"
                >
                  {contact.phone}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function ResponderView({
  initialCode = "",
  cardToken = "",
  incident = {},
  sample = false,
  sampleRecord,
  initialRecord = null,
}: {
  initialCode?: string;
  cardToken?: string;
  incident?: ResponderIncident;
  sample?: boolean;
  sampleRecord?: ResponderRecord;
  initialRecord?: ResponderRecord | null;
}) {
  const [code, setCode] = React.useState(normaliseResponderCode(initialCode));
  const [record, setRecord] = React.useState<ResponderRecord | null>(initialRecord);
  const [phase, setPhase] = React.useState<"entry" | "locked" | "expired">("entry");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);
  const timeZone = mounted ? undefined : "UTC";

  React.useEffect(() => {
    if (sample || initialRecord || record) return;
    if (!isResponderCardToken(cardToken)) return;
    try {
      const raw = window.sessionStorage.getItem(
        `pronoia.responder.unlocked.${cardToken.trim().toLowerCase()}`,
      );
      if (!raw) return;
      const parsed = JSON.parse(raw) as ResponderRecord;
      if (parsed && typeof parsed === "object") setRecord(parsed);
    } catch {
      // No saved unlock on this device; the code entry still works.
    }
  }, [cardToken, initialRecord, record, sample]);

  const submit = async (value: string) => {
    const clean = normaliseResponderCode(value);
    if (clean.length !== 6) {
      setError("Enter all six digits.");
      return;
    }
    setError(null);

    if (sample) {
      if (clean === "482913" && sampleRecord) {
        setRecord(sampleRecord);
        return;
      }
      setError("That code is not right. Try again.");
      return;
    }

    setBusy(true);
    try {
      const result = await redeemResponderCode(cardToken, clean);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.status === "ok") {
        setRecord(result.record);
        return;
      }
      if (result.status === "locked") {
        setPhase("locked");
        setRecord(null);
        return;
      }
      if (result.status === "expired") {
        setPhase("expired");
        setRecord(null);
        return;
      }
      setError("That code is not right. Try again.");
    } catch {
      setError("The code couldn't be checked. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const lockAgain = () => {
    setRecord(null);
    setCode("");
    setPhase("entry");
    setError(null);
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(
          `pronoia.responder.unlocked.${cardToken.trim().toLowerCase()}`,
        );
      } catch {
        // Storage may be blocked; locking the screen still clears the record here.
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (!isResponderCardToken(cardToken)) {
    return (
      <div className="mx-auto grid w-full max-w-[640px] gap-4">
        <section className={sectionClass}>
          <h1 className="text-[length:var(--t-section)]">Responder link incomplete.</h1>
          <p className="mt-3 text-[var(--muted-foreground)]">
            Scan the owner&apos;s QR code again, or ask them to show a new paramedic code.
          </p>
        </section>
      </div>
    );
  }

  if (phase === "locked" || phase === "expired") {
    return (
      <div className="mx-auto grid w-full max-w-[640px] gap-4">
        <section className={sectionClass}>
          <h1 className="text-[length:var(--t-section)]">
            {phase === "locked" ? "This code is locked." : "This code has expired."}
          </h1>
          <p className="mt-3 text-[var(--muted-foreground)]">
            {phase === "locked"
              ? "Five wrong tries were made. Ask the owner to show a new code."
              : "The code was used already or its 30 minutes have passed. Ask the owner to show a new code."}
          </p>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                setPhase("entry");
                setCode("");
                setError(null);
              }}
              className={outlineButton}
            >
              Enter another code
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (record) {
    return (
      <div className="mx-auto w-full max-w-[720px]">
        <RecordView
          record={record}
          incident={incident}
          sample={sample}
          timeZone={timeZone}
          onLock={lockAgain}
        />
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

      <IncidentCard incident={incident} sample={sample} />

      <section className={sectionClass} aria-labelledby="codeHeading">
        <h2 id="codeHeading" className="text-[length:var(--t-card)]">
          Enter the responder code
        </h2>
        <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Ask the owner for the six digits shown on their phone.
        </p>
        <div className="mt-4">
          <CodeEntry
            value={code}
            onChange={(value) => {
              setCode(value);
              if (error) setError(null);
            }}
            onComplete={(value) => void submit(value)}
            label="Responder code"
            hint="Six digits, shown as 3+3."
            error={error ?? undefined}
            disabled={busy}
            autoFocus={!initialCode}
          />
        </div>
        {sample ? (
          <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Sample code: 482 913
          </p>
        ) : null}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => void submit(code)}
            disabled={busy || code.length !== 6}
            className={primaryButton}
          >
            {busy ? "Checking..." : "Open record"}
          </button>
        </div>
      </section>
    </div>
  );
}
