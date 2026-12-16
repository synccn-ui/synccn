"use client";

import type * as React from "react";
import { cn } from "@/lib/utils";
import { useControllable } from "@/lib/hooks";

/** Characters in a mask that accept input. Anything else is a literal. */
const TOKENS: Record<string, RegExp> = {
  "9": /\d/,
  a: /[a-zA-Z]/,
  "*": /[a-zA-Z0-9]/,
};

/** Ready-made masks for common formats. */
export const masks = {
  date: "99/99/9999",
  time: "99:99",
  card: "9999 9999 9999 9999",
  cvc: "999",
  expiry: "99/99",
  postcode: "a9 9aa",
  zip: "99999-9999",
  phoneUS: "(999) 999-9999",
  ssn: "999-99-9999",
} as const;

/** Keeps only characters a token could accept, so literals never leak into the raw value. */
const unformat = (value: string) => value.replace(/[^a-zA-Z0-9]/g, "");

/**
 * Fits raw characters into the mask. Literals are only written once a character
 * follows them, so the value never ends in a literal and Backspace always
 * removes something the user typed.
 */
function format(raw: string, mask: string) {
  let out = "";
  let at = 0;
  for (const slot of mask) {
    if (at >= raw.length) break;
    const token = TOKENS[slot];
    if (!token) {
      out += slot;
      continue;
    }
    // Drop characters that don't fit this slot, like a letter in a digit slot.
    while (at < raw.length && !token.test(raw[at])) at++;
    if (at >= raw.length) break;
    out += raw[at++];
  }
  // Trim a trailing literal written just before the input ran out.
  while (out.length && !TOKENS[mask[out.length - 1]]) out = out.slice(0, -1);
  return out;
}

export interface MaskedInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "className"> {
  /**
   * Pattern to enforce: `9` a digit, `a` a letter, `*` either. Anything else is
   * a literal the field fills in, and must not be a letter or digit. Use a value
   * from `masks` or write your own.
   */
  mask: string;
  /** Controlled value, masked. */
  value?: string;
  /** Initial value when uncontrolled. */
  defaultValue?: string;
  /** Called with the masked value and the raw characters behind it. */
  onValueChange?: (value: string, raw: string) => void;
  /** Shows the unfilled rest of the mask as a faint hint. */
  showMask?: boolean;
  /** Marks the field invalid while it's partly filled. */
  requireComplete?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Text input that formats as you type: dates, card numbers, phone numbers.
 * Separators appear on their own, and pasted text is reformatted to fit.
 */
export function MaskedInput({
  mask,
  value,
  defaultValue = "",
  onValueChange,
  showMask = false,
  requireComplete = false,
  className,
  "aria-invalid": ariaInvalid,
  ...props
}: MaskedInputProps) {
  const [val, setVal] = useControllable({
    value: value !== undefined ? format(unformat(value), mask) : undefined,
    defaultValue: format(unformat(defaultValue), mask),
    onChange: (v: string) => onValueChange?.(v, unformat(v)),
  });

  const slots = [...mask].filter((c) => TOKENS[c]).length;
  const partial = val.length > 0 && unformat(val).length < slots;

  return (
    <span className={cn("relative inline-flex w-full items-center", className)}>
      <input
        value={val}
        onChange={(e) => setVal(format(unformat(e.target.value), mask))}
        inputMode={/^[9\W]*$/.test(mask) ? "numeric" : "text"}
        autoComplete="off"
        maxLength={mask.length}
        aria-invalid={(requireComplete && partial) || ariaInvalid || undefined}
        className={cn(
          "h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-sm shadow-xs transition-[color,box-shadow]",
          "placeholder:font-sans placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25",
          "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
        )}
        {...props}
      />
      {showMask && val.length > 0 && (
        // Drawn over the input in the same monospace font, so the hint lines up after the typed text.
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-px flex items-center whitespace-pre px-3 font-mono text-sm">
          <span className="invisible">{val}</span>
          <span className="text-muted-foreground/50">{mask.slice(val.length).replace(/[9a*]/g, "_")}</span>
        </span>
      )}
    </span>
  );
}
