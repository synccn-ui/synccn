"use client";

import type * as React from "react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { useControllable } from "@/lib/hooks";
import { Button } from "@/registry/ui/button";
import { Checkbox } from "@/registry/ui/checkbox";
import { DatePicker } from "@/registry/ui/date-picker";
import { Input, Label } from "@/registry/ui/input";
import { MultiSelect } from "@/registry/ui/multi-select";
import { RadioGroup } from "@/registry/ui/radio-group";
import { SaveStatus, type SaveState } from "@/registry/ui/save-status";
import { Select } from "@/registry/ui/select";
import { Slider } from "@/registry/ui/slider";
import { Switch } from "@/registry/ui/switch";
import { Textarea } from "@/registry/ui/textarea";

/** Every control a schema field can render. */
export type FormSchemaFieldType =
  | "text"
  | "email"
  | "password"
  | "number"
  | "textarea"
  | "select"
  | "multiselect"
  | "checkbox"
  | "switch"
  | "radio"
  | "date"
  | "slider";

/** One choice for select, multiselect and radio fields. */
export interface FormSchemaOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface FormSchemaField {
  /** Key in the values object. */
  name: string;
  /** Visible label. */
  label: string;
  /** Which control to render. */
  type: FormSchemaFieldType;
  /** Help text under the control, hidden while there's an error. */
  description?: string;
  /** Placeholder for text, textarea, select and date fields. */
  placeholder?: string;
  /** Choices for select, multiselect and radio. */
  options?: FormSchemaOption[];
  /** Must have a value (or be checked) to submit. */
  required?: boolean;
  /** Lowest number for number and slider fields. */
  min?: number;
  /** Highest number for number and slider fields. */
  max?: number;
  /** Step for number and slider fields. */
  step?: number;
  /** Regex the text value has to match. */
  pattern?: string | RegExp;
  /** Message shown when `pattern` doesn't match. */
  patternMessage?: string;
  /** Shortest allowed text length. */
  minLength?: number;
  /** Longest allowed text length. */
  maxLength?: number;
  /** Extra check; return a message to fail, nothing to pass. */
  validate?: (value: unknown, values: Record<string, unknown>) => string | null | undefined | false | void;
  /** Only render the field when this returns true. */
  showIf?: (values: Record<string, unknown>) => boolean;
  /**
   * Columns the field takes in the two-column grid: 1 is half width, 2 is full.
   * @default 2
   */
  colSpan?: 1 | 2;
  /** Fields sharing a group are rendered under one heading. */
  group?: string;
  /** Prevents changes to this field. */
  disabled?: boolean;
}

/** Field name to message, for both client-side and server-side errors. */
export type FormErrors = Record<string, string>;

export interface SchemaFormProps {
  /** The schema: one entry per control, in render order. */
  fields: FormSchemaField[];
  /** Controlled values, keyed by field name. */
  values?: Record<string, unknown>;
  /** Starting values when uncontrolled. */
  defaultValues?: Record<string, unknown>;
  /** Called with the whole values object on every change. */
  onValuesChange?: (values: Record<string, unknown>) => void;
  /**
   * Called on a valid submit. Return a `{ field: message }` object to show
   * server-side errors, or nothing when it succeeded.
   */
  onSubmit?: (values: Record<string, unknown>) => void | FormErrors | Promise<void | FormErrors | undefined>;
  /** Called after changes settle; turns on the autosave status line. */
  onAutosave?: (values: Record<string, unknown>) => void | Promise<void>;
  /**
   * Milliseconds of quiet before autosaving.
   * @default 1200
   */
  autosaveDelay?: number;
  /** Text under the form heading area, above the fields. */
  description?: React.ReactNode;
  /**
   * Submit button label.
   * @default "Save changes"
   */
  submitLabel?: string;
  /**
   * Reset button label.
   * @default "Reset"
   */
  resetLabel?: string;
  /** Warns before leaving the page while there are unsaved changes. */
  guardUnsavedChanges?: boolean;
  /**
   * Lists every error above the form after a failed submit.
   * @default true
   */
  errorSummary?: boolean;
  /** Disables every control and the buttons. */
  disabled?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const isEmpty = (v: unknown) =>
  v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0) || (v instanceof Date && Number.isNaN(v.getTime()));

/**
 * Checks every visible field in a schema and returns a `{ field: message }` map.
 * Empty object means the values are valid.
 */
export function validateSchema(fields: FormSchemaField[], values: Record<string, unknown>): FormErrors {
  const errors: FormErrors = {};
  for (const f of fields) {
    if (f.showIf && !f.showIf(values)) continue;
    const v = values[f.name];
    let msg: string | undefined;
    if (f.required && (f.type === "checkbox" || f.type === "switch") && v !== true) msg = `${f.label} is required.`;
    else if (f.required && isEmpty(v)) msg = `${f.label} is required.`;
    else if (!isEmpty(v)) {
      if (f.type === "email" && typeof v === "string" && !EMAIL.test(v.trim())) msg = "Enter a valid email address.";
      else if (typeof v === "string" && f.minLength && v.trim().length < f.minLength)
        msg = `${f.label} must be at least ${f.minLength} characters.`;
      else if (typeof v === "string" && f.maxLength && v.length > f.maxLength) msg = `${f.label} must be ${f.maxLength} characters or fewer.`;
      else if (typeof v === "string" && f.pattern && !new RegExp(f.pattern).test(v)) msg = f.patternMessage || `${f.label} is not in the expected format.`;
      else if (f.type === "number") {
        const n = Number(v);
        if (Number.isNaN(n)) msg = `${f.label} must be a number.`;
        else if (f.min !== undefined && n < f.min) msg = `${f.label} must be ${f.min} or more.`;
        else if (f.max !== undefined && n > f.max) msg = `${f.label} must be ${f.max} or less.`;
      }
    }
    if (!msg && f.validate) {
      const custom = f.validate(v, values);
      if (typeof custom === "string" && custom) msg = custom;
    }
    if (msg) errors[f.name] = msg;
  }
  return errors;
}

function initialValue(f: FormSchemaField): unknown {
  if (f.type === "checkbox" || f.type === "switch") return false;
  if (f.type === "multiselect") return [];
  if (f.type === "slider") return f.min ?? 0;
  if (f.type === "date") return null;
  if (f.type === "radio") return f.options?.[0]?.value ?? "";
  return "";
}

/**
 * Renders a whole form from a schema: grouped sections, conditional fields, validation
 * on blur and submit, dirty tracking with an unsaved-changes guard, and optional autosave.
 */
export function SchemaForm({
  fields,
  values,
  defaultValues,
  onValuesChange,
  onSubmit,
  onAutosave,
  autosaveDelay = 1200,
  description,
  submitLabel = "Save changes",
  resetLabel = "Reset",
  guardUnsavedChanges = false,
  errorSummary = true,
  disabled = false,
  className,
}: SchemaFormProps) {
  const uid = useId();
  const base = useMemo(() => {
    const out: Record<string, unknown> = {};
    for (const f of fields) out[f.name] = f.name in (defaultValues || {}) ? (defaultValues as Record<string, unknown>)[f.name] : initialValue(f);
    return out;
  }, [fields]); // eslint-disable-line react-hooks/exhaustive-deps

  const [current, setCurrent] = useControllable<Record<string, unknown>>({
    value: values,
    defaultValue: base,
    onChange: onValuesChange,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saved, setSaved] = useState<Record<string, unknown>>(values ?? base);
  const refs = useRef<Record<string, HTMLDivElement | null>>({});

  const dirty = useMemo(() => JSON.stringify(current) !== JSON.stringify(saved), [current, saved]);
  const visible = useMemo(() => fields.filter((f) => !f.showIf || f.showIf(current)), [fields, current]);
  const shown = (name: string) => (submitted || touched[name]) && errors[name];
  const listed = visible.filter((f) => errors[f.name]);

  const focusField = useCallback((name: string) => {
    const host = refs.current[name];
    const target =
      host?.querySelector<HTMLElement>(
        'input:not([type="hidden"]),textarea,select,button,[role="slider"],[role="combobox"],[tabindex]:not([tabindex="-1"])'
      ) || host;
    target?.focus({ preventScroll: true });
    host?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);

  const set = (name: string, v: unknown) => {
    setCurrent((prev) => ({ ...prev, [name]: v }));
    if (errors[name]) setErrors(({ [name]: _gone, ...rest }) => rest);
  };

  const blur = (f: FormSchemaField) => {
    setTouched((t) => ({ ...t, [f.name]: true }));
    const next = validateSchema([f], current);
    setErrors((e) => {
      const { [f.name]: _gone, ...rest } = e;
      return next[f.name] ? { ...rest, [f.name]: next[f.name] } : rest;
    });
  };

  // Autosave once changes settle, reporting progress through SaveStatus.
  useEffect(() => {
    if (!onAutosave || !dirty) return;
    setSaveState("unsaved");
    const snapshot = current;
    const t = setTimeout(async () => {
      if (Object.keys(validateSchema(fields, snapshot)).length) return;
      setSaveState("saving");
      try {
        await onAutosave(snapshot);
        setSaved(snapshot);
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, autosaveDelay);
    return () => clearTimeout(t);
  }, [current, dirty, autosaveDelay]); // eslint-disable-line react-hooks/exhaustive-deps

  // Browser-level guard, opt-in so demos and wizards aren't affected.
  useEffect(() => {
    if (!guardUnsavedChanges || !dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [guardUnsavedChanges, dirty]);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitted(true);
    const found = validateSchema(visible, current);
    setErrors(found);
    const first = visible.find((f) => found[f.name]);
    if (first) {
      requestAnimationFrame(() => focusField(first.name));
      return;
    }
    setSubmitting(true);
    setSaveState(onAutosave ? "saving" : "idle");
    try {
      const result = await onSubmit?.(current);
      if (result && typeof result === "object" && Object.keys(result).length) {
        setErrors(result);
        setSaveState(onAutosave ? "error" : "idle");
        const bad = visible.find((f) => result[f.name])?.name || Object.keys(result)[0];
        requestAnimationFrame(() => focusField(bad));
        return;
      }
      setSaved(current);
      setSubmitted(false);
      setTouched({});
      if (onAutosave) setSaveState("saved");
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setCurrent(saved);
    setErrors({});
    setTouched({});
    setSubmitted(false);
    if (onAutosave) setSaveState("idle");
  };

  const sections = useMemo(() => {
    const out: { group?: string; fields: FormSchemaField[] }[] = [];
    for (const f of visible) {
      const last = out[out.length - 1];
      if (last && last.group === f.group) last.fields.push(f);
      else out.push({ group: f.group, fields: [f] });
    }
    return out;
  }, [visible]);

  const control = (f: FormSchemaField, ids: { id: string; describedBy?: string; invalid: boolean }) => {
    const off = disabled || f.disabled || submitting;
    const v = current[f.name];
    const aria = { "aria-describedby": ids.describedBy, "aria-invalid": ids.invalid || undefined };
    switch (f.type) {
      case "textarea":
        return (
          <Textarea
            id={ids.id}
            value={(v as string) ?? ""}
            placeholder={f.placeholder}
            maxLength={f.maxLength}
            disabled={off}
            onChange={(e) => set(f.name, e.target.value)}
            onBlur={() => blur(f)}
            {...aria}
          />
        );
      case "select":
        return (
          <Select
            options={f.options || []}
            value={(v as string) || undefined}
            onValueChange={(next) => set(f.name, next)}
            placeholder={f.placeholder}
            disabled={off}
            aria-label={f.label}
          />
        );
      case "multiselect":
        return (
          <MultiSelect
            options={(f.options || []).map((o) => ({ value: o.value, label: o.label }))}
            value={(v as string[]) ?? []}
            onValueChange={(next) => set(f.name, next)}
            placeholder={f.placeholder}
          />
        );
      case "checkbox":
        return (
          <Checkbox
            id={ids.id}
            checked={v === true}
            onCheckedChange={(next) => set(f.name, next === true)}
            label={f.label}
            disabled={off}
          />
        );
      case "switch":
        return <Switch id={ids.id} checked={v === true} onCheckedChange={(next) => set(f.name, next)} label={f.label} disabled={off} />;
      case "radio":
        return (
          <RadioGroup
            options={(f.options || []).map((o) => ({ value: o.value, label: o.label, description: o.description, disabled: o.disabled }))}
            value={(v as string) ?? ""}
            onValueChange={(next) => set(f.name, next)}
            label={f.label}
          />
        );
      case "date":
        return (
          <DatePicker
            value={(v as Date | null) ?? null}
            onChange={(next) => set(f.name, next)}
            placeholder={f.placeholder || "Pick a date"}
          />
        );
      case "slider":
        return (
          <Slider
            value={[Number(v ?? f.min ?? 0)]}
            onValueChange={([next]) => set(f.name, next)}
            min={f.min ?? 0}
            max={f.max ?? 100}
            step={f.step ?? 1}
            disabled={off}
            showValue
            aria-label={f.label}
          />
        );
      default:
        return (
          <Input
            id={ids.id}
            type={f.type}
            value={(v as string | number | undefined) ?? ""}
            placeholder={f.placeholder}
            min={f.min}
            max={f.max}
            step={f.step}
            maxLength={f.maxLength}
            disabled={off}
            onChange={(e) => set(f.name, f.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
            onBlur={() => blur(f)}
            {...aria}
          />
        );
    }
  };

  return (
    <form noValidate onSubmit={submit} className={cn("grid w-full gap-6", className)}>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}

      {errorSummary && submitted && listed.length > 0 && (
        <div
          role="alert"
          tabIndex={-1}
          className="grid animate-in gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm"
        >
          <p className="flex items-center gap-2 font-medium text-destructive">
            <CircleAlert className="size-4 shrink-0" />
            {listed.length === 1 ? "There's 1 problem with this form" : `There are ${listed.length} problems with this form`}
          </p>
          <ul className="grid gap-1 pl-6">
            {listed.map((f) => (
              <li key={f.name} className="list-disc text-muted-foreground">
                <button
                  type="button"
                  onClick={() => focusField(f.name)}
                  className="rounded text-left underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {f.label}: {errors[f.name]}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {sections.map((section, si) => (
        <fieldset key={section.group || `s${si}`} className="grid gap-4" disabled={disabled}>
          {section.group && (
            <legend className="text-sm font-semibold">{section.group}</legend>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            {section.fields.map((f) => {
              const id = `${uid}-${f.name}`;
              const descId = f.description ? `${id}-d` : undefined;
              const errId = shown(f.name) ? `${id}-e` : undefined;
              const describedBy = [descId, errId].filter(Boolean).join(" ") || undefined;
              const invalid = !!shown(f.name);
              const inline = f.type === "checkbox" || f.type === "switch";
              const grouped = inline || f.type === "select" || f.type === "multiselect" || f.type === "radio" || f.type === "date" || f.type === "slider";
              return (
                <div
                  key={f.name}
                  ref={(el) => {
                    refs.current[f.name] = el;
                  }}
                  role={grouped ? "group" : undefined}
                  aria-labelledby={grouped && !inline ? `${id}-l` : undefined}
                  aria-label={inline ? f.label : undefined}
                  aria-describedby={grouped ? describedBy : undefined}
                  aria-invalid={grouped && invalid ? true : undefined}
                  onBlur={
                    grouped
                      ? (e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) blur(f);
                        }
                      : undefined
                  }
                  className={cn("grid animate-in content-start gap-2", (f.colSpan ?? 2) === 2 && "sm:col-span-2")}
                >
                  {!inline && (
                    <Label id={`${id}-l`} htmlFor={grouped ? undefined : id} className="flex items-center gap-1">
                      {f.label}
                      {f.required && <span className="text-destructive">*</span>}
                    </Label>
                  )}
                  {control(f, { id, describedBy: grouped ? undefined : describedBy, invalid })}
                  {f.description && !invalid && (
                    <p id={descId} className="text-xs text-muted-foreground">
                      {f.description}
                    </p>
                  )}
                  {invalid && (
                    <p id={errId} className="flex items-center gap-1.5 text-xs text-destructive">
                      <CircleAlert className="size-3.5 shrink-0" />
                      {errors[f.name]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <span className="text-xs text-muted-foreground">
          {onAutosave ? (
            <SaveStatus state={saveState} />
          ) : dirty ? (
            "You have unsaved changes"
          ) : null}
        </span>
        <span className="flex items-center gap-2">
          {dirty && (
            <Button type="button" variant="ghost" size="sm" onClick={reset} disabled={disabled || submitting}>
              {resetLabel}
            </Button>
          )}
          <Button type="submit" size="sm" loading={submitting} disabled={disabled}>
            {submitLabel}
          </Button>
        </span>
      </div>
    </form>
  );
}
