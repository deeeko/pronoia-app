"use client";

import * as React from "react";
import { Info, Plus } from "lucide-react";
import type { RemoveItemResult, SaveItemResult, SaveResult } from "@/app/join/actions";
import { buttonVariants } from "@/components/ui/button";
import {
  BLOOD_GROUPS,
  bloodGroupLabel,
  PREGNANCY_CHOICES,
  SEVERITIES,
  STATUS_CHOICES,
  type BloodGroupValue,
  type EssentialDraft,
  type EssentialsInitial,
  type EssentialStatus,
  type PregnancyValue,
  type Severity,
  type StoredItemOf,
} from "@/lib/essentials";
import { isRecognisedMedicine, suggestMedicines } from "@/lib/medicines";
import { cn } from "@/lib/utils";
import { ErrorText, SaveStatus, useSaveStatus } from "./save-status";

/*
 * Step 3, Emergency essentials (DESIGN-SCREENS 2.4): blood group, allergies,
 * medicines, conditions, implants and devices, and pregnancy. Nothing is chosen
 * in advance; each starts as "Not answered". Every answer saves as it changes.
 */
export type EssentialsActions = {
  saveBloodGroup: (value: string) => Promise<SaveResult>;
  savePregnancy: (value: string) => Promise<SaveResult>;
  saveEssentialStatus: (list: string, status: string) => Promise<SaveResult>;
  saveEssentialItem: (id: string | null, draft: EssentialDraft) => Promise<SaveItemResult>;
  removeEssentialItem: (list: string, id: string) => Promise<RemoveItemResult>;
};

type Run = <T extends SaveResult>(save: () => Promise<T>) => Promise<T | { ok: false; error: string }>;

const BOX = "rounded-[var(--r-card)] border bg-[var(--surface)] p-4";
const BOX_SOME = "border-[var(--text)]";
const BOX_QUIET = "border-[var(--border)]";
const BOX_HEAD = "flex flex-wrap items-center justify-between gap-x-3.5 gap-y-2.5";
const H3 = "font-[family-name:var(--fh)] text-[length:var(--t-card)] leading-[1.2] font-extrabold";
const ST = "text-[length:var(--t-small)] font-semibold text-[var(--muted-foreground)]";
const ST_NA = "text-[length:var(--t-small)] font-semibold text-[var(--muted-foreground)] italic";
const DIVIDER = "mt-3.5 border-t border-[var(--border)] pt-3.5";
const ITEMS = "grid gap-2";
const ITEM_BTN =
  "grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-0.5 rounded-[var(--r-btn)] bg-[var(--bg)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--muted)] max-[400px]:grid-cols-1";
const ITEM_NAME =
  "col-start-1 row-start-1 font-[family-name:var(--fh)] text-[length:var(--base)] leading-[1.25] font-extrabold break-words";
const CHIP =
  "col-start-2 row-start-1 justify-self-end self-center rounded-[6px] border-[1.5px] border-transparent bg-[var(--surface)] px-2 py-1 font-[family-name:var(--fh)] text-[13px] leading-none font-extrabold whitespace-nowrap text-[var(--primary)] max-[400px]:col-start-1 max-[400px]:row-start-2 max-[400px]:mt-1 max-[400px]:mb-0.5 max-[400px]:justify-self-start";
const CHIP_SEVERE = "border-[var(--emergency)] bg-[var(--red-tint)]";
const ITEM_DETAIL =
  "col-start-1 row-start-2 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)] max-[400px]:row-start-3";
const ITEM_UNKNOWN =
  "col-span-full mt-0.5 flex items-center gap-1.5 text-[length:var(--t-small)] leading-[1.35] font-bold text-[var(--primary)]";
const ADD_BTN =
  "mt-2 flex min-h-12 w-full items-center gap-2 rounded-[var(--r-btn)] border-[1.5px] border-dashed border-[var(--input)] bg-transparent px-3 text-left font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)] transition-colors hover:bg-[var(--muted)] active:scale-[0.99]";
const EDITOR = "grid gap-3.5 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--bg)] p-3.5";
const EDITOR_TITLE = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const FLABEL = "font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold";
const FINPUT =
  "h-12 w-full min-w-0 rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3.5 text-[length:var(--base)] text-[var(--primary)] outline-none placeholder:text-[var(--muted-foreground)] focus-visible:border-2 focus-visible:border-[var(--text)] disabled:bg-[var(--muted)]";
const FHINT = "text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]";

/* ---------- shared pieces ---------- */

function Box({ some, children }: { some: boolean; children: React.ReactNode }) {
  return <section className={cn(BOX, some ? BOX_SOME : BOX_QUIET)}>{children}</section>;
}

function BoxHead({ title, value }: { title: string; value: React.ReactNode }) {
  return (
    <div className={BOX_HEAD}>
      <h3 className={H3}>{title}</h3>
      {value}
    </div>
  );
}

function NotAnsweredText() {
  return <span className={ST_NA}>Not answered</span>;
}

function listStatusLabel(status: EssentialStatus, count: number) {
  if (status === "none") return <span className={ST}>None</span>;
  if (status === "listed") return <span className={ST}>{count} added</span>;
  return <NotAnsweredText />;
}

function Segmented({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value: string;
  choices: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="mt-3 grid w-full grid-cols-3 gap-1 rounded-[var(--r-card)] bg-[var(--bg)] p-1">
      {choices.map((c) => {
        const on = value === c.value;
        return (
          <button
            key={c.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(c.value)}
            className={cn(
              "min-h-11 rounded-[var(--r-btn)] border-[1.5px] px-2 py-1.5 font-[family-name:var(--fh)] text-[length:var(--t-small)] leading-[1.15] font-extrabold transition-colors",
              /* Upright inside the button: at 320 wide an italic last letter touched the border. */
              on && c.value === "not_answered"
                ? "border-[var(--input)] bg-[var(--surface)] text-[var(--primary)]"
                : on
                  ? "border-[var(--text)] bg-[var(--text)] text-[var(--surface)]"
                  : "border-transparent hover:bg-[var(--muted)]",
            )}
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
}

function ItemButton({
  name,
  chip,
  severe,
  detail,
  unknown,
  onEdit,
}: {
  name: string;
  chip?: string;
  severe?: boolean;
  detail?: string;
  unknown?: boolean;
  onEdit: () => void;
}) {
  return (
    <button type="button" onClick={onEdit} className={ITEM_BTN}>
      <b className={ITEM_NAME}>{name}</b>
      {chip ? <span className={cn(CHIP, severe && CHIP_SEVERE)}>{chip}</span> : null}
      {detail ? <small className={ITEM_DETAIL}>{detail}</small> : null}
      {unknown ? (
        <span className={ITEM_UNKNOWN}>
          <Info aria-hidden="true" className="size-4 shrink-0 text-[var(--emergency)]" />
          Could not be checked against the medicine list
        </span>
      ) : null}
    </button>
  );
}

function AddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={ADD_BTN}>
      <Plus aria-hidden="true" className="size-5 shrink-0" />
      {label}
    </button>
  );
}

function Field({
  id,
  label,
  optional,
  value,
  onChange,
  placeholder,
  maxLength,
  autoComplete,
}: {
  id: string;
  label: string;
  optional?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength: number;
  autoComplete?: string;
}) {
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className={FLABEL}>
        {label}
        {optional ? (
          <small className="ml-1.5 font-[family-name:var(--fb)] text-[length:var(--t-small)] font-semibold text-[var(--muted-foreground)]">
            Optional
          </small>
        ) : null}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={autoComplete ?? "off"}
        className={FINPUT}
      />
    </div>
  );
}

function EditorError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="text-[length:var(--t-small)]">
      <ErrorText>{message}</ErrorText>
    </p>
  );
}

function EditorButtons({
  busy,
  onSave,
  onCancel,
  onRemove,
  removeLabel,
}: {
  busy: boolean;
  onSave: () => void;
  onCancel: () => void;
  onRemove?: () => void;
  removeLabel?: string;
}) {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onSave}
          disabled={busy}
          className={cn(buttonVariants({ variant: "default", size: "sm" }), "min-w-0 flex-1")}
        >
          {busy ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0")}
        >
          Cancel
        </button>
      </div>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          disabled={busy}
          aria-label={removeLabel}
          className={cn(buttonVariants({ variant: "destructive", size: "sm" }), "w-full")}
        >
          Remove
        </button>
      ) : null}
    </>
  );
}

/* ---------- the screen ---------- */

export function EssentialsForm({
  initial,
  actions,
}: {
  initial: EssentialsInitial;
  actions: EssentialsActions;
}) {
  const { state, run } = useSaveStatus();
  return (
    <div className="mt-7 grid gap-3">
      <BloodGroupBox initial={initial.bloodGroup} run={run} actions={actions} />
      <AllergiesBox initialStatus={initial.status.allergies} initialItems={initial.items.allergies} run={run} actions={actions} />
      <MedicationsBox initialStatus={initial.status.medications} initialItems={initial.items.medications} run={run} actions={actions} />
      <SimpleListBox
        list="conditions"
        title="Conditions"
        addLabel="Add a condition"
        editorTitle="condition"
        fieldLabel="Condition"
        placeholder="e.g. Asthma"
        initialStatus={initial.status.conditions}
        initialItems={initial.items.conditions}
        run={run}
        actions={actions}
      />
      <SimpleListBox
        list="devices"
        title="Implants and devices"
        addLabel="Add an implant or device"
        editorTitle="implant or device"
        fieldLabel="Implant or device"
        placeholder="e.g. Pacemaker"
        initialStatus={initial.status.devices}
        initialItems={initial.items.devices}
        run={run}
        actions={actions}
      />
      <PregnancyBox initial={initial.pregnancy} run={run} actions={actions} />
      <SaveStatus state={state} className="mt-1" />
    </div>
  );
}

/* ---------- blood group ---------- */

function BloodGroupBox({
  initial,
  run,
  actions,
}: {
  initial: BloodGroupValue;
  run: Run;
  actions: EssentialsActions;
}) {
  const [value, setValue] = React.useState<BloodGroupValue>(initial);

  /* Tapping the chosen group again clears it back to "Not answered". */
  const choose = (next: BloodGroupValue) => {
    const chosen = value === next ? "not_answered" : next;
    setValue(chosen);
    void run(() => actions.saveBloodGroup(chosen));
  };

  const buttonClass = (on: boolean) =>
    cn(
      "h-12 rounded-[var(--r-btn)] border-[1.5px] font-[family-name:var(--fm)] text-[length:var(--base)] font-normal transition-colors active:scale-[0.97]",
      on
        ? "border-[var(--text)] bg-[var(--text)] text-[var(--surface)]"
        : "border-[var(--input)] bg-[var(--surface)] text-[var(--primary)] hover:bg-[var(--muted)]",
    );

  return (
    <Box some={value !== "not_answered"}>
      <BoxHead
        title="Blood group"
        value={
          value === "not_answered" ? (
            <NotAnsweredText />
          ) : value === "not_known" ? (
            <span className={ST}>I don't know</span>
          ) : (
            <span className={cn(ST, "num font-medium")}>{bloodGroupLabel(value)}</span>
          )
        }
      />
      <div className={DIVIDER}>
        <div role="group" aria-label="Blood group" className="grid grid-cols-4 gap-2">
          {BLOOD_GROUPS.map((g) => {
            const on = value === g.value;
            return (
              <button
                key={g.value}
                type="button"
                aria-pressed={on}
                onClick={() => choose(g.value)}
                className={buttonClass(on)}
              >
                {g.label}
              </button>
            );
          })}
          <button
            type="button"
            aria-pressed={value === "not_known"}
            onClick={() => choose("not_known")}
            className={cn(buttonClass(value === "not_known"), "col-span-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold")}
          >
            I don't know
          </button>
        </div>
      </div>
    </Box>
  );
}

/* ---------- pregnancy ---------- */

function PregnancyBox({
  initial,
  run,
  actions,
}: {
  initial: PregnancyValue;
  run: Run;
  actions: EssentialsActions;
}) {
  const [value, setValue] = React.useState<PregnancyValue>(initial);

  const choose = (next: PregnancyValue) => {
    setValue(next);
    void run(() => actions.savePregnancy(next));
  };

  return (
    <Box some={value !== "not_answered"}>
      <BoxHead
        title="Pregnancy"
        value={value === "yes" ? <span className={ST}>Yes</span> : value === "no" ? <span className={ST}>No</span> : <NotAnsweredText />}
      />
      <Segmented label="Pregnancy" value={value} choices={PREGNANCY_CHOICES} onChange={(v) => choose(v as PregnancyValue)} />
    </Box>
  );
}

/* ---------- allergies ---------- */

type AllergyEditor = {
  id: string | null;
  substance: string;
  reaction: string;
  severity: Severity | "";
  error: string | null;
};

function AllergiesBox({
  initialStatus,
  initialItems,
  run,
  actions,
}: {
  initialStatus: EssentialStatus;
  initialItems: StoredItemOf<"allergies">[];
  run: Run;
  actions: EssentialsActions;
}) {
  const [status, setStatus] = React.useState<EssentialStatus>(initialStatus);
  const [items, setItems] = React.useState<StoredItemOf<"allergies">[]>(initialItems);
  const [editor, setEditor] = React.useState<AllergyEditor | null>(null);
  const [busy, setBusy] = React.useState(false);

  const changeStatus = (next: EssentialStatus) => {
    setStatus(next);
    setEditor(null);
    void run(() => actions.saveEssentialStatus("allergies", next));
  };

  const save = async () => {
    if (!editor || busy) return;
    setBusy(true);
    const draft: EssentialDraft = {
      list: "allergies",
      fields: { substance: editor.substance, reaction: editor.reaction, severity: editor.severity },
    };
    const res = await run(() => actions.saveEssentialItem(editor.id, draft));
    setBusy(false);
    if (!res.ok) {
      setEditor((e) => (e ? { ...e, error: res.error } : e));
      return;
    }
    const item = res.item;
    if (item.list !== "allergies") return;
    setItems((prev) => (editor.id ? prev.map((i) => (i.id === item.id ? item : i)) : [...prev, item]));
    setStatus(res.status);
    setEditor(null);
  };

  const remove = async () => {
    if (!editor?.id || busy) return;
    setBusy(true);
    const res = await run(() => actions.removeEssentialItem("allergies", editor.id as string));
    setBusy(false);
    if (!res.ok) {
      setEditor((e) => (e ? { ...e, error: res.error } : e));
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== editor.id));
    setStatus(res.status);
    setEditor(null);
  };

  return (
    <Box some={status === "listed"}>
      <BoxHead title="Allergies" value={listStatusLabel(status, items.length)} />
      <Segmented label="Allergies" value={status} choices={STATUS_CHOICES} onChange={(v) => changeStatus(v as EssentialStatus)} />
      {status === "listed" ? (
        <div className={cn(DIVIDER, "grid gap-2")}>
          {items.length > 0 ? (
            <div className={ITEMS}>
              {items.map((item) =>
                editor?.id === item.id ? (
                  <div key={item.id} className={EDITOR}>
                    <p className={EDITOR_TITLE}>Edit allergy</p>
                    <Field
                      id="allergy-substance"
                      label="Substance"
                      value={editor.substance}
                      onChange={(v) => setEditor({ ...editor, substance: v, error: null })}
                      placeholder="e.g. Penicillin"
                      maxLength={120}
                    />
                    <Field
                      id="allergy-reaction"
                      label="Reaction"
                      optional
                      value={editor.reaction}
                      onChange={(v) => setEditor({ ...editor, reaction: v, error: null })}
                      placeholder="e.g. Hives"
                      maxLength={300}
                    />
                    <SeverityPicker
                      value={editor.severity}
                      onChange={(v) => setEditor({ ...editor, severity: v, error: null })}
                    />
                    <EditorError message={editor.error} />
                    <EditorButtons busy={busy} onSave={save} onCancel={() => setEditor(null)} onRemove={remove} removeLabel="Remove this allergy" />
                  </div>
                ) : (
                  <ItemButton
                    key={item.id}
                    name={item.substance}
                    chip={item.severity === "severe" ? "Severe" : item.severity === "moderate" ? "Moderate" : item.severity === "mild" ? "Mild" : undefined}
                    severe={item.severity === "severe"}
                    detail={item.reaction || undefined}
                    onEdit={() =>
                      setEditor({
                        id: item.id,
                        substance: item.substance,
                        reaction: item.reaction,
                        severity: item.severity === "unknown" ? "" : item.severity,
                        error: null,
                      })
                    }
                  />
                ),
              )}
            </div>
          ) : null}
          {editor && editor.id === null ? (
            <div className={EDITOR}>
              <p className={EDITOR_TITLE}>Add an allergy</p>
              <Field
                id="allergy-substance"
                label="Substance"
                value={editor.substance}
                onChange={(v) => setEditor({ ...editor, substance: v, error: null })}
                placeholder="e.g. Penicillin"
                maxLength={120}
              />
              <Field
                id="allergy-reaction"
                label="Reaction"
                optional
                value={editor.reaction}
                onChange={(v) => setEditor({ ...editor, reaction: v, error: null })}
                placeholder="e.g. Hives"
                maxLength={300}
              />
              <SeverityPicker value={editor.severity} onChange={(v) => setEditor({ ...editor, severity: v, error: null })} />
              <EditorError message={editor.error} />
              <EditorButtons busy={busy} onSave={save} onCancel={() => setEditor(null)} />
            </div>
          ) : (
            <AddRow
              label="Add an allergy"
              onClick={() => setEditor({ id: null, substance: "", reaction: "", severity: "", error: null })}
            />
          )}
        </div>
      ) : null}
    </Box>
  );
}

function SeverityPicker({ value, onChange }: { value: Severity | ""; onChange: (v: Severity) => void }) {
  return (
    <div className="grid gap-1">
      <span id="severity-label" className={FLABEL}>
        Severity
      </span>
      <div role="group" aria-labelledby="severity-label" className="flex flex-wrap gap-2">
        {SEVERITIES.map((s) => {
          const on = value === s.value;
          return (
            <button
              key={s.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(s.value)}
              className={cn(
                "inline-flex min-h-11 items-center rounded-[var(--r-btn)] border-[1.5px] px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold transition-colors",
                on
                  ? "border-[var(--text)] bg-[var(--text)] text-[var(--surface)]"
                  : "border-[var(--input)] bg-[var(--surface)] text-[var(--primary)] hover:bg-[var(--muted)]",
              )}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- medicines ---------- */

type MedicineEditor = {
  id: string | null;
  genericName: string;
  dose: string;
  frequency: string;
  asNeeded: boolean;
  error: string | null;
};

function MedicationsBox({
  initialStatus,
  initialItems,
  run,
  actions,
}: {
  initialStatus: EssentialStatus;
  initialItems: StoredItemOf<"medications">[];
  run: Run;
  actions: EssentialsActions;
}) {
  const [status, setStatus] = React.useState<EssentialStatus>(initialStatus);
  const [items, setItems] = React.useState<StoredItemOf<"medications">[]>(initialItems);
  const [editor, setEditor] = React.useState<MedicineEditor | null>(null);
  const [busy, setBusy] = React.useState(false);

  const changeStatus = (next: EssentialStatus) => {
    setStatus(next);
    setEditor(null);
    void run(() => actions.saveEssentialStatus("medications", next));
  };

  const save = async () => {
    if (!editor || busy) return;
    setBusy(true);
    const draft: EssentialDraft = {
      list: "medications",
      fields: {
        genericName: editor.genericName,
        dose: editor.dose,
        frequency: editor.frequency,
        asNeeded: editor.asNeeded,
      },
    };
    const res = await run(() => actions.saveEssentialItem(editor.id, draft));
    setBusy(false);
    if (!res.ok) {
      setEditor((e) => (e ? { ...e, error: res.error } : e));
      return;
    }
    const item = res.item;
    if (item.list !== "medications") return;
    setItems((prev) => (editor.id ? prev.map((i) => (i.id === item.id ? item : i)) : [...prev, item]));
    setStatus(res.status);
    setEditor(null);
  };

  const remove = async () => {
    if (!editor?.id || busy) return;
    setBusy(true);
    const res = await run(() => actions.removeEssentialItem("medications", editor.id as string));
    setBusy(false);
    if (!res.ok) {
      setEditor((e) => (e ? { ...e, error: res.error } : e));
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== editor.id));
    setStatus(res.status);
    setEditor(null);
  };

  const renderEditor = (ed: MedicineEditor, editing: boolean) => (
    <div className={EDITOR}>
      <p className={EDITOR_TITLE}>{editing ? "Edit medicine" : "Add a medicine"}</p>
      <MedicineNameField
        value={ed.genericName}
        onChange={(v) => setEditor({ ...ed, genericName: v, error: null })}
      />
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field
          id="med-dose"
          label="Dose"
          value={ed.dose}
          onChange={(v) => setEditor({ ...ed, dose: v, error: null })}
          placeholder="e.g. 25 mg"
          maxLength={60}
        />
        {!ed.asNeeded ? (
          <Field
            id="med-frequency"
            label="How often"
            value={ed.frequency}
            onChange={(v) => setEditor({ ...ed, frequency: v, error: null })}
            placeholder="e.g. Once a day"
            maxLength={120}
          />
        ) : null}
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
        <input
          type="checkbox"
          checked={ed.asNeeded}
          onChange={(e) => setEditor({ ...ed, asNeeded: e.target.checked, error: null })}
          className="size-5 accent-[var(--primary)]"
        />
        As needed
      </label>
      <EditorError message={ed.error} />
      <EditorButtons
        busy={busy}
        onSave={save}
        onCancel={() => setEditor(null)}
        onRemove={editing ? remove : undefined}
        removeLabel="Remove this medicine"
      />
    </div>
  );

  return (
    <Box some={status === "listed"}>
      <BoxHead title="Medicines" value={listStatusLabel(status, items.length)} />
      <Segmented label="Medicines" value={status} choices={STATUS_CHOICES} onChange={(v) => changeStatus(v as EssentialStatus)} />
      {status === "listed" ? (
        <div className={cn(DIVIDER, "grid gap-2")}>
          {items.length > 0 ? (
            <div className={ITEMS}>
              {items.map((item) =>
                editor?.id === item.id ? (
                  <React.Fragment key={item.id}>
                    {renderEditor(editor, true)}
                  </React.Fragment>
                ) : (
                  <ItemButton
                    key={item.id}
                    name={item.genericName}
                    chip={item.dose || undefined}
                    detail={item.asNeeded ? "As needed" : item.frequency || undefined}
                    unknown={!item.recognised}
                    onEdit={() =>
                      setEditor({
                        id: item.id,
                        genericName: item.genericName,
                        dose: item.dose,
                        frequency: item.frequency,
                        asNeeded: item.asNeeded,
                        error: null,
                      })
                    }
                  />
                ),
              )}
            </div>
          ) : null}
          {editor && editor.id === null ? (
            renderEditor(editor, false)
          ) : (
            <AddRow
              label="Add a medicine"
              onClick={() =>
                setEditor({ id: null, genericName: "", dose: "", frequency: "", asNeeded: false, error: null })
              }
            />
          )}
        </div>
      ) : null}
    </Box>
  );
}

function MedicineNameField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const suggestions = React.useMemo(() => suggestMedicines(value, 8), [value]);
  const typed = value.trim().length > 0;
  const recognised = typed && isRecognisedMedicine(value);

  return (
    <div
      className="grid gap-1"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <label htmlFor="med-name" className={FLABEL}>
        Medicine name
      </label>
      <input
        ref={inputRef}
        id="med-name"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search generic names"
        maxLength={120}
        autoComplete="off"
        aria-describedby="med-name-hint"
        className={FINPUT}
      />
      {open && suggestions.length > 0 ? (
        <ul
          aria-label="Generic names"
          className="mt-1 grid max-h-[228px] gap-0.5 overflow-auto rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] p-1"
        >
          {suggestions.map((name) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => {
                  onChange(name);
                  setOpen(false);
                  inputRef.current?.focus();
                }}
                className="flex min-h-11 w-full items-center rounded-[6px] px-3 text-left font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold hover:bg-[var(--sea-tint)]"
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p id="med-name-hint" className={FHINT}>
        {!typed
          ? "Pick from the list, or type a name that is not on it."
          : recognised
            ? "On the medicine list."
            : "Not on the list. It will be kept as typed and marked as not checked."}
      </p>
    </div>
  );
}

/* ---------- conditions and implants/devices ---------- */

type SimpleList = "conditions" | "devices";
type SimpleItem = StoredItemOf<SimpleList>;

function SimpleListBox({
  list,
  title,
  addLabel,
  editorTitle,
  fieldLabel,
  placeholder,
  initialStatus,
  initialItems,
  run,
  actions,
}: {
  list: SimpleList;
  title: string;
  addLabel: string;
  editorTitle: string;
  fieldLabel: string;
  placeholder: string;
  initialStatus: EssentialStatus;
  initialItems: SimpleItem[];
  run: Run;
  actions: EssentialsActions;
}) {
  const [status, setStatus] = React.useState<EssentialStatus>(initialStatus);
  const [items, setItems] = React.useState<SimpleItem[]>(initialItems);
  const [editor, setEditor] = React.useState<{ id: string | null; value: string; error: string | null } | null>(null);
  const [busy, setBusy] = React.useState(false);

  const itemName = (item: SimpleItem) => (item.list === "devices" ? item.kind : item.name);

  const changeStatus = (next: EssentialStatus) => {
    setStatus(next);
    setEditor(null);
    void run(() => actions.saveEssentialStatus(list, next));
  };

  const save = async () => {
    if (!editor || busy) return;
    setBusy(true);
    const draft: EssentialDraft =
      list === "conditions"
        ? { list: "conditions", fields: { name: editor.value } }
        : { list: "devices", fields: { kind: editor.value } };
    const res = await run(() => actions.saveEssentialItem(editor.id, draft));
    setBusy(false);
    if (!res.ok) {
      setEditor((e) => (e ? { ...e, error: res.error } : e));
      return;
    }
    const item = res.item as SimpleItem;
    if (item.list !== list) return;
    setItems((prev) => (editor.id ? prev.map((i) => (i.id === item.id ? item : i)) : [...prev, item]));
    setStatus(res.status);
    setEditor(null);
  };

  const remove = async () => {
    if (!editor?.id || busy) return;
    setBusy(true);
    const res = await run(() => actions.removeEssentialItem(list, editor.id as string));
    setBusy(false);
    if (!res.ok) {
      setEditor((e) => (e ? { ...e, error: res.error } : e));
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== editor.id));
    setStatus(res.status);
    setEditor(null);
  };

  const renderEditor = (ed: { id: string | null; value: string; error: string | null }) => (
    <div className={EDITOR}>
      <p className={EDITOR_TITLE}>{ed.id ? `Edit ${editorTitle}` : addLabel}</p>
      <Field
        id={`${list}-name`}
        label={fieldLabel}
        value={ed.value}
        onChange={(v) => setEditor({ ...ed, value: v, error: null })}
        placeholder={placeholder}
        maxLength={120}
      />
      <EditorError message={ed.error} />
      <EditorButtons
        busy={busy}
        onSave={save}
        onCancel={() => setEditor(null)}
        onRemove={ed.id ? remove : undefined}
        removeLabel={`Remove this ${editorTitle}`}
      />
    </div>
  );

  return (
    <Box some={status === "listed"}>
      <BoxHead title={title} value={listStatusLabel(status, items.length)} />
      <Segmented label={title} value={status} choices={STATUS_CHOICES} onChange={(v) => changeStatus(v as EssentialStatus)} />
      {status === "listed" ? (
        <div className={cn(DIVIDER, "grid gap-2")}>
          {items.length > 0 ? (
            <div className={ITEMS}>
              {items.map((item) =>
                editor?.id === item.id ? (
                  <React.Fragment key={item.id}>{renderEditor(editor)}</React.Fragment>
                ) : (
                  <ItemButton
                    key={item.id}
                    name={itemName(item)}
                    onEdit={() => setEditor({ id: item.id, value: itemName(item), error: null })}
                  />
                ),
              )}
            </div>
          ) : null}
          {editor && editor.id === null ? (
            renderEditor(editor)
          ) : (
            <AddRow label={addLabel} onClick={() => setEditor({ id: null, value: "", error: null })} />
          )}
        </div>
      ) : null}
    </Box>
  );
}
