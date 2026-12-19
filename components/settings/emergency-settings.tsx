"use client";

import * as React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { saveSettings } from "@/app/app/settings/actions";
import { type SaveState, useSaveStatus } from "@/components/join/save-status";
import {
  deleteEmergencyContact,
  reorderEmergencyContacts,
  saveEmergencyContact,
} from "@/app/app/settings/emergency-actions";
import { SettingsDeepLink } from "@/components/settings/settings-deep-link";
import {
  BackToSettings,
  SettingsCard,
  SettingsLinkRow,
  ToggleRow,
} from "@/components/settings/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CONTACT_KIND_LABELS,
  CONTACT_KIND_OPTIONS,
  formatPhone,
  isContactKind,
  isValidPhone,
  nextAlertOrder,
  orderContacts,
  reorderContacts,
  splitPhone,
  toE164,
  type ContactKind,
  type EmergencyContact,
} from "@/lib/contacts";
import { CALLING_CODES } from "@/lib/regions";
import type { PersonSettings } from "@/lib/settings";

type TeamNotice = { kind: "saved" | "error"; message: string } | null;

type FormState = {
  kind: ContactKind;
  firstName: string;
  phoneCountry: string;
  phone: string;
  relationship: string;
};

function emptyForm(phoneCountry: string): FormState {
  return {
    kind: "contact",
    firstName: "",
    phoneCountry,
    phone: "",
    relationship: "",
  };
}

function phoneCountryForCallingCode(callingCode: string, preferredCountry: string): string {
  const preferred = preferredCountry.trim().toUpperCase();
  if (CALLING_CODES.some((item) => item.code === preferred && item.callingCode === callingCode)) {
    return preferred;
  }
  return CALLING_CODES.find((item) => item.callingCode === callingCode)?.code ?? "NG";
}

const LABEL = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const HINT = "text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]";
const SELECT =
  "h-12 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3.5 text-[length:var(--base)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]";

const CALLING_CODE_GROUPS = [...new Set(CALLING_CODES.map((item) => item.region))].map(
  (region) => ({
    region,
    items: CALLING_CODES.filter((item) => item.region === region),
  }),
);

export function EmergencySettings({
  settings,
  card,
  initialContacts,
  homeCountry = "NG",
  sample = false,
}: {
  settings: PersonSettings;
  card: { printed: string; createdAt: string } | null;
  initialContacts: EmergencyContact[];
  homeCountry?: string;
  sample?: boolean;
}) {
  const defaultPhoneCountry = CALLING_CODES.some((item) => item.code === homeCountry.toUpperCase())
    ? homeCountry.toUpperCase()
    : "NG";
  const [contacts, setContacts] = React.useState(initialContacts);
  const [form, setForm] = React.useState<FormState>(() => emptyForm(defaultPhoneCountry));
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [teamNotice, setTeamNotice] = React.useState<TeamNotice>(null);
  const [alone, setAlone] = React.useState(settings.aloneCheckIn);
  const { state: aloneStatus, run: runAlone } = useSaveStatus();

  React.useEffect(() => {
    setContacts(initialContacts);
  }, [initialContacts]);

  const teamStatus: SaveState = busy
    ? { kind: "saving" }
    : teamNotice
      ? teamNotice.kind === "saved"
        ? { kind: "saved" }
        : { kind: "error", message: teamNotice.message }
      : { kind: "idle" };

  const ordered = orderContacts(contacts);
  const contactsOnly = ordered.filter((contact) => contact.kind === "contact");
  const services = ordered.filter((contact) => contact.kind !== "contact");

  const resetForm = () => {
    setForm(emptyForm(defaultPhoneCountry));
    setEditingId(null);
  };

  const startEdit = (contact: EmergencyContact) => {
    const split = splitPhone(contact.phone, defaultPhoneCountry);
    setForm({
      kind: contact.kind,
      firstName: contact.firstName,
      phoneCountry: phoneCountryForCallingCode(split.callingCode, defaultPhoneCountry),
      phone: split.localNumber,
      relationship: contact.relationship ?? "",
    });
    setEditingId(contact.id);
    setDeletingId(null);
    setTeamNotice(null);
  };

  const handleSave = async () => {
    setTeamNotice(null);
    const firstName = form.firstName.trim();
    if (!firstName) {
      setTeamNotice({ kind: "error", message: "Add a first name." });
      return;
    }
    if (firstName.length > 80) {
      setTeamNotice({ kind: "error", message: "Keep the first name to 80 characters or fewer." });
      return;
    }
    const phone = toE164(form.phoneCountry, form.phone);
    if (!isValidPhone(phone)) {
      setTeamNotice({ kind: "error", message: "Add a valid phone number." });
      return;
    }
    if (!isContactKind(form.kind)) {
      setTeamNotice({ kind: "error", message: "Choose the kind of entry." });
      return;
    }
    const relationship = form.relationship.trim() ? form.relationship.trim() : null;
    if (relationship && relationship.length > 160) {
      setTeamNotice({
        kind: "error",
        message: "Keep the relationship or note to 160 characters or fewer.",
      });
      return;
    }
    const input = { firstName, phone, relationship, kind: form.kind };

    if (sample) {
      const existing = editingId ? contacts.find((contact) => contact.id === editingId) : undefined;
      const entry: EmergencyContact = {
        id: editingId ?? `sample-contact-${Date.now()}`,
        firstName,
        phone,
        relationship,
        kind: form.kind,
        alertOrder: existing?.alertOrder ?? nextAlertOrder(contacts),
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      };
      setContacts((prev) =>
        editingId ? prev.map((contact) => (contact.id === editingId ? entry : contact)) : [...prev, entry],
      );
      resetForm();
      setTeamNotice({ kind: "saved", message: editingId ? "Entry updated." : "Entry added." });
      return;
    }

    setBusy(true);
    try {
      const result = await saveEmergencyContact(editingId, input);
      if (!result.ok) {
        setTeamNotice({ kind: "error", message: result.error });
        return;
      }
      setContacts((prev) =>
        editingId
          ? prev.map((contact) => (contact.id === editingId ? result.contact : contact))
          : [...prev, result.contact],
      );
      resetForm();
      setTeamNotice({ kind: "saved", message: editingId ? "Entry updated." : "Entry added." });
    } catch {
      setTeamNotice({
        kind: "error",
        message: "That contact wasn't saved. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setTeamNotice(null);
    if (sample) {
      setContacts((prev) => prev.filter((contact) => contact.id !== id));
      if (editingId === id) resetForm();
      setDeletingId(null);
      return;
    }
    setBusy(true);
    try {
      const result = await deleteEmergencyContact(id);
      if (!result.ok) {
        setTeamNotice({ kind: "error", message: result.error });
        return;
      }
      setContacts((prev) => prev.filter((contact) => contact.id !== id));
      if (editingId === id) resetForm();
      setDeletingId(null);
    } catch {
      setTeamNotice({
        kind: "error",
        message: "That contact wasn't deleted. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const moveContact = async (id: string, direction: "up" | "down") => {
    setTeamNotice(null);
    const previous = contacts;
    const reordered = reorderContacts(contactsOnly, id, direction);
    setContacts([...reordered, ...contacts.filter((contact) => contact.kind !== "contact")]);
    if (sample) return;
    setBusy(true);
    try {
      const result = await reorderEmergencyContacts(reordered.map((contact) => contact.id));
      if (!result.ok) {
        setContacts(previous);
        setTeamNotice({ kind: "error", message: result.error });
      }
    } catch {
      setContacts(previous);
      setTeamNotice({
        kind: "error",
        message: "The order wasn't saved. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const changeAlone = async (next: boolean) => {
    const previous = alone;
    setAlone(next);
    const result = await runAlone(() =>
      sample ? Promise.resolve({ ok: true as const }) : saveSettings({ aloneCheckIn: next }),
    );
    if (!result.ok) setAlone(previous);
  };

  const renderRow = (contact: EmergencyContact, index: number, listLength: number, reorderable: boolean) => (
    <li key={contact.id} className="border-b border-[var(--border)] py-3 last:border-b-0">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          {!reorderable ? (
            <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
              {CONTACT_KIND_LABELS[contact.kind]}
            </p>
          ) : null}
          <b className="block font-[family-name:var(--fh)] font-extrabold">{contact.firstName}</b>
          <p className="num text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            {formatPhone(contact.phone)}
          </p>
          {contact.relationship ? (
            <p className="text-[length:var(--t-small)] italic text-[var(--muted-foreground)]">
              {contact.relationship}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {reorderable ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={`Move ${contact.firstName} up`}
                disabled={busy || index === 0}
                onClick={() => void moveContact(contact.id, "up")}
              >
                <ChevronUp aria-hidden="true" className="size-5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={`Move ${contact.firstName} down`}
                disabled={busy || index === listLength - 1}
                onClick={() => void moveContact(contact.id, "down")}
              >
                <ChevronDown aria-hidden="true" className="size-5" />
              </Button>
            </>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => startEdit(contact)}
            disabled={busy}
          >
            Edit
          </Button>
          {deletingId === contact.id ? (
            <>
              <Button
                type="button"
                variant="destructive"
                size="xs"
                onClick={() => void handleDelete(contact.id)}
                disabled={busy}
              >
                Delete
              </Button>
              <Button
                type="button"
                variant="quiet"
                size="xs"
                onClick={() => setDeletingId(null)}
                disabled={busy}
              >
                Cancel
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="quiet"
              size="xs"
              onClick={() => setDeletingId(contact.id)}
              disabled={busy}
            >
              Delete
            </Button>
          )}
        </div>
      </div>
    </li>
  );

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <BackToSettings />
      <SettingsDeepLink />

      <SettingsCard title="Emergency card" id="card" sample={sample}>
        <p className={HINT}>Print it, save the lock-screen picture or make a new code.</p>
        <div className="mt-2">
          <SettingsLinkRow
            href="/app/card"
            label="Open your emergency card"
            value={card ? `Active · printed ${card.printed}` : "No card yet"}
          />
        </div>
      </SettingsCard>

      <SettingsCard title="Practice drill" sample={sample}>
        <p className={HINT}>
          Walk through the emergency flow with an invented casualty. Nothing is real and no one is
          alerted.
        </p>
        <div className="mt-2">
          <SettingsLinkRow
            href="/app/emergency?practice=1"
            label="Practise a drill"
            value="Start"
          />
        </div>
      </SettingsCard>

      <SettingsCard title="Response team" id="response-team" sample={sample} status={teamStatus}>
        <div>
          <h3 className={LABEL}>Contacts</h3>
          <p className={HINT}>In your order. Use the arrows to move one. Pronoia does not message them for you.</p>
          {contactsOnly.length === 0 ? (
            <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              No contacts yet. Add one below.
            </p>
          ) : (
            <ul className="mt-1">
              {contactsOnly.map((contact, index) =>
                renderRow(contact, index, contactsOnly.length, true),
              )}
            </ul>
          )}
        </div>

        <div className="mt-4 border-t border-[var(--border)] pt-4">
          <h3 className={LABEL}>Doctor, hospital and insurer</h3>
          {services.length === 0 ? (
            <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              None added. Add one below if you have one.
            </p>
          ) : (
            <ul className="mt-1">
              {services.map((contact, index) => renderRow(contact, index, services.length, false))}
            </ul>
          )}
        </div>

        <div className="mt-4 border-t border-[var(--border)] pt-4">
          <h3 className={LABEL}>{editingId ? "Edit entry" : "Add to your response team"}</h3>
          <div className="mt-3 grid gap-3">
            <div className="grid gap-1.5">
              <label htmlFor="contactKind" className={LABEL}>
                Kind
              </label>
              <select
                id="contactKind"
                value={form.kind}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, kind: event.target.value as ContactKind }))
                }
                className={SELECT}
              >
                {CONTACT_KIND_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="contactFirstName" className={LABEL}>
                First name
              </label>
              <Input
                id="contactFirstName"
                type="text"
                value={form.firstName}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, firstName: event.target.value }))
                }
                placeholder="First name"
              />
            </div>
            <div className="grid gap-1.5">
              <span className={LABEL}>Phone</span>
              <div className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)] gap-2 sm:grid-cols-[200px_minmax(0,1fr)]">
                <select
                  id="contactCallingCode"
                  aria-label="Country calling code"
                  value={form.phoneCountry}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, phoneCountry: event.target.value }))
                  }
                  className={SELECT}
                >
                  {CALLING_CODE_GROUPS.map((group) => (
                    <optgroup key={group.region} label={group.region}>
                      {group.items.map((item) => (
                        <option key={item.code} value={item.code}>
                          {item.country} ({item.callingCode})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <Input
                  id="contactPhone"
                  type="tel"
                  inputMode="tel"
                  aria-label="Local phone number"
                  value={form.phone}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, phone: event.target.value }))
                  }
                  placeholder="801 034 7658"
                />
              </div>
              <p className={HINT}>Choose the country code, then type the local number.</p>
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="contactRelationship" className={LABEL}>
                Relationship or note (optional)
              </label>
              <Input
                id="contactRelationship"
                type="text"
                value={form.relationship}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, relationship: event.target.value }))
                }
                placeholder="Sister, clinic, policy number"
              />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <Button type="button" onClick={() => void handleSave()} disabled={busy}>
              {busy ? "Saving..." : editingId ? "Save changes" : "Add entry"}
            </Button>
            {editingId ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resetForm();
                  setTeamNotice(null);
                }}
                disabled={busy}
              >
                Cancel
              </Button>
            ) : null}
          </div>
        </div>

      </SettingsCard>

      <SettingsCard title="Alone check-in" id="alone-check-in" sample={sample} status={aloneStatus}>
        <ToggleRow
          label="Alone check-in"
          checked={alone}
          onChange={(next) => void changeAlone(next)}
        />
      </SettingsCard>
    </div>
  );
}
