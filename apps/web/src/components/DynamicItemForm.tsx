import { type FieldDefinition, ITEM_IMPORT_MAX_CELL_LENGTH, ITEM_STATUSES, type ItemStatus } from "@mycollections/core";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ItemInput } from "../lib/api-client.js";
import { scopedId } from "../lib/dom-id.js";

type DraftValue = string | boolean | string[];

interface DynamicItemFormProps {
  fields: FieldDefinition[];
  onSubmit: (payload: ItemInput) => void;
  initialStatus?: ItemStatus;
  initialValues?: Record<string, unknown>;
  submitLabel?: string;
  /**
   * Names the form, for the editor that replaces a row (#367).
   *
   * Opening the editor takes the item's own fields off the screen, so a user
   * who has just been put inside it has nothing left saying which item they
   * are editing. A named `<form>` is a landmark, and entering it is announced
   * before its first control — which is where the name belongs, rather than on
   * the control itself.
   */
  label?: string;
  /**
   * Put focus on the first control as the form appears (#367).
   *
   * The APG disclosure rule: a user who opened this is meant to be in it. Only
   * the row editor asks — the add-item form is part of the page, not something
   * that opened.
   */
  focusOnOpen?: boolean;
  onCancel?: () => void;
  pending?: boolean;
  /**
   * Changes to clear the form back to its initial values (#368).
   *
   * The add-item form has to be empty again once an item is saved — a form still
   * holding what it submitted is how pressing Enter a second time made a
   * duplicate. Remounting it with a `key` would do the same job and take focus
   * with it: the submit button the user is standing on would be a different
   * element afterwards, which is the orphaned focus of #367 arriving by the back
   * door. So the signal resets the state in place and the DOM never moves.
   *
   * The row editor passes nothing: it closes on save rather than clearing.
   */
  resetSignal?: number;
}

/**
 * A web address the server takes (#465): http or https, in any case. Browsers
 * accept any scheme in `type="url"` — javascript:, ftp:, mailto: — and the
 * server refuses those, so the form says so first. `pattern` is matched whole.
 */
const WEB_ADDRESS_PATTERN = "[hH][tT][tT][pP][sS]?://.+";

/**
 * The multiselect choices an item was saved with that the field no longer
 * offers (#465). They stay ticked, and stay on screen once cleared, so an edit
 * can keep or drop them; hidden, they would ride along with no way to remove them.
 */
function staleChoices(field: FieldDefinition, saved: unknown): string[] {
  if (field.type !== "multiselect" || !Array.isArray(saved)) return [];
  const stale = saved.filter(
    (choice): choice is string => typeof choice === "string" && !field.options.includes(choice),
  );
  return [...new Set(stale)];
}

function toDraft(field: FieldDefinition, raw: unknown): DraftValue {
  if (field.type === "boolean") return Boolean(raw);
  if (field.type === "multiselect") return Array.isArray(raw) ? (raw as string[]) : [];
  if (field.type === "tags") return Array.isArray(raw) ? (raw as string[]).join(", ") : raw == null ? "" : String(raw);
  return raw == null ? "" : String(raw);
}

function fromDraft(field: FieldDefinition, value: DraftValue): unknown {
  switch (field.type) {
    case "boolean":
      return Boolean(value);
    case "number":
    case "currency":
    case "rating":
      return value === "" ? null : Number(value);
    case "multiselect":
      return value as string[];
    case "tags":
      return String(value)
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    default:
      return value;
  }
}

export function DynamicItemForm({
  fields,
  onSubmit,
  initialStatus,
  initialValues = {},
  submitLabel,
  label,
  focusOnOpen = false,
  onCancel,
  pending = false,
  resetSignal = 0,
}: DynamicItemFormProps) {
  const { t } = useTranslation("items");
  // Per instance, never literal (#369): the collection screen renders this form
  // twice at once — the add-item form and a row's editor, from the same fields —
  // and a `<label for>` resolves to the first element in the document with that
  // id, so shared ids named one form's controls twice and the other's not at all.
  const idPrefix = useId();
  const statusId = scopedId(idPrefix, "status");
  const [status, setStatus] = useState<ItemStatus>(initialStatus ?? "owned");
  // Whether the user has picked a status in this entry (#42). Until they do,
  // the status follows `initialStatus`; once they have, it is theirs.
  const [statusTouched, setStatusTouched] = useState(false);
  const [values, setValues] = useState<Record<string, DraftValue>>(() =>
    Object.fromEntries(fields.map((f) => [f.id, toDraft(f, initialValues[f.id])])),
  );

  // Adjusted during render rather than in an effect, which is React's own
  // answer for state that has to follow a prop: the re-render happens before
  // anything is painted, so the cleared form is the first thing shown. An
  // effect would also have to list `initialValues` among its dependencies — a
  // fresh object on every render — and so would run on every one of them.
  const [lastReset, setLastReset] = useState(resetSignal);
  if (lastReset !== resetSignal) {
    setLastReset(resetSignal);
    setStatus(initialStatus ?? "owned");
    setStatusTouched(false);
    setValues(Object.fromEntries(fields.map((f) => [f.id, toDraft(f, initialValues[f.id])])));
  }
  // The add-item form starts on Wanted under the Remaining tab and on Owned
  // elsewhere (#42, R16), and the tab can change while the form is on screen.
  // The status follows a *change* of the prop only while the user has not
  // picked one: a tab switch must not turn a half-typed Ordered item into an
  // Owned one, and a row editor whose item is fetched again with another
  // status must not overwrite the draft. A reset starts a fresh, untouched entry.
  const [lastInitialStatus, setLastInitialStatus] = useState(initialStatus);
  if (lastInitialStatus !== initialStatus) {
    setLastInitialStatus(initialStatus);
    if (!statusTouched) setStatus(initialStatus ?? "owned");
  }

  const statusRef = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (focusOnOpen) statusRef.current?.focus();
  }, [focusOnOpen]);

  function setValue(id: string, value: DraftValue) {
    setValues((prev) => ({ ...prev, [id]: value }));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // The refusal that `disabled` used to carry (#368). The attribute is gone
    // because Chrome drops focus to <body> the moment the focused control
    // becomes disabled, so the button that reports its own progress threw the
    // user out of the page; `aria-disabled` says the same thing to a screen
    // reader and keeps them on it, and this is what stops the second send.
    if (pending) return;
    const out: Record<string, unknown> = {};
    for (const field of fields) {
      out[field.id] = fromDraft(field, values[field.id] ?? toDraft(field, undefined));
    }
    onSubmit({ status, fields: out });
  }

  return (
    <form onSubmit={handleSubmit} className="dynamic-item-form" aria-label={label}>
      <div className="form-row">
        <label htmlFor={statusId}>{t("status_label")}</label>
        <select
          id={statusId}
          ref={statusRef}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ItemStatus);
            setStatusTouched(true);
          }}
        >
          {ITEM_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status_${s}`)}
            </option>
          ))}
        </select>
      </div>

      {fields.map((field) => (
        <FieldControl
          key={field.id}
          field={field}
          inputId={scopedId(idPrefix, "field", field.id)}
          value={values[field.id] ?? ""}
          onChange={(v) => setValue(field.id, v)}
          staleChoices={staleChoices(field, initialValues[field.id])}
          savedText={toDraft(field, initialValues[field.id])}
        />
      ))}

      <div className="form-actions">
        <button type="submit" className="touch-target" aria-disabled={pending || undefined}>
          {submitLabel ?? t("save")}
        </button>
        {onCancel && (
          <button type="button" className="touch-target button-quiet" onClick={onCancel}>
            {t("cancel")}
          </button>
        )}
      </div>
    </form>
  );
}

interface FieldControlProps {
  field: FieldDefinition;
  /** Unique to this form instance; see `idPrefix` in `DynamicItemForm`. */
  inputId: string;
  value: DraftValue;
  onChange: (value: DraftValue) => void;
  /** A multiselect's saved choices that are no longer among its options. */
  staleChoices: readonly string[];
  /**
   * The value as the item was saved. A web address saved before the http(s) rule
   * stays as it is unless the user changes it: the server keeps an unchanged
   * value, so the form must not refuse to send it.
   */
  savedText: DraftValue;
}

function FieldControl({ field, inputId, value, onChange, staleChoices, savedText }: FieldControlProps) {
  if (field.type === "boolean") {
    return (
      <div className="form-row">
        <label htmlFor={inputId} className="checkbox-row">
          <input id={inputId} type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
          {field.label}
        </label>
      </div>
    );
  }

  if (field.type === "select") {
    return (
      <div className="form-row">
        <label htmlFor={inputId}>{field.label}</label>
        <select id={inputId} value={String(value)} onChange={(e) => onChange(e.target.value)} required={field.required}>
          <option value="">—</option>
          {field.options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (field.type === "rating") {
    const ratings = Array.from({ length: field.max + 1 }, (_, i) => i);
    return (
      <div className="form-row">
        <label htmlFor={inputId}>{field.label}</label>
        <select id={inputId} value={String(value)} onChange={(e) => onChange(e.target.value)} required={field.required}>
          <option value="">—</option>
          {ratings.map((n) => (
            <option key={n} value={String(n)}>
              {n}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (field.type === "multiselect") {
    const selected = Array.isArray(value) ? value : [];
    return (
      <fieldset className="form-row">
        <legend>{field.label}</legend>
        {[...field.options, ...staleChoices].map((opt) => (
          <label key={opt} className="checkbox-row">
            <input
              type="checkbox"
              checked={selected.includes(opt)}
              onChange={(e) => onChange(e.target.checked ? [...selected, opt] : selected.filter((o) => o !== opt))}
            />
            {opt}
          </label>
        ))}
      </fieldset>
    );
  }

  const inputType =
    field.type === "number" || field.type === "currency"
      ? "number"
      : field.type === "date"
        ? "date"
        : field.type === "url" || field.type === "image"
          ? "url"
          : field.type === "email"
            ? "email"
            : "text";

  return (
    <div className="form-row">
      <label htmlFor={inputId}>{field.label}</label>
      <input
        id={inputId}
        type={inputType}
        value={String(value)}
        onChange={(e) => onChange(e.target.value)}
        required={field.required}
        step={field.type === "currency" ? "0.01" : undefined}
        maxLength={inputType === "number" || inputType === "date" ? undefined : ITEM_IMPORT_MAX_CELL_LENGTH}
        pattern={inputType === "url" && value !== savedText ? WEB_ADDRESS_PATTERN : undefined}
      />
    </div>
  );
}
