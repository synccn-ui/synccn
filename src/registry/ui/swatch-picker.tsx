"use client";

import { useRef } from "react";
import { Check, Plus } from "lucide-react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface Swatch {
  /** Any CSS colour. */
  value: string;
  /** Spoken and shown on hover, e.g. "Ocean". */
  name: string;
}

export interface SwatchPickerProps {
  swatches: Swatch[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Adds a "custom colour" button that opens the system picker. */
  allowCustom?: boolean;
  /** @default "md" */
  size?: "sm" | "md" | "lg";
  /** Accessible name for the group. */
  "aria-label"?: string;
  /** Extra classes for the root element. */
  className?: string;
}

const SIZES = { sm: "size-6", md: "size-8", lg: "size-10" };

/**
 * A row of colour swatches to choose from, for labels, avatars, themes and calendars. Each
 * has a name for screen readers, arrow keys move between them, and you can add a custom colour.
 */
export function SwatchPicker({ swatches, value, defaultValue, onValueChange, allowCustom, size = "md", "aria-label": ariaLabel = "Colour", className }: SwatchPickerProps) {
  const [v, setV] = useControllable({ value, defaultValue: defaultValue ?? swatches[0]?.value, onChange: onValueChange });
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const custom = useRef<HTMLInputElement>(null);
  const i = swatches.findIndex((s) => s.value === v);
  const isCustom = i < 0 && !!v;

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn("flex flex-wrap items-center gap-2", className)}
      onKeyDown={(e) => {
        const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = (Math.max(0, i) + d + swatches.length) % swatches.length;
        setV(swatches[n].value);
        refs.current[n]?.focus();
      }}
    >
      {swatches.map((s, n) => {
        const on = s.value === v;
        return (
          <button
            key={s.value}
            ref={(el) => {
              refs.current[n] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={s.name}
            title={s.name}
            tabIndex={on || (i < 0 && n === 0) ? 0 : -1}
            onClick={() => setV(s.value)}
            className={cn("grid place-items-center rounded-full ring-offset-2 ring-offset-background transition-[box-shadow,transform] hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", SIZES[size], on && "ring-2 ring-foreground/80")}
            style={{ background: s.value, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.1)" }}
          >
            {on && <Check className="size-1/2 text-white drop-shadow-[0_1px_1px_rgb(0_0_0/0.5)]" strokeWidth={3} />}
          </button>
        );
      })}
      {allowCustom && (
        <>
          <button
            type="button"
            role="radio"
            aria-checked={isCustom}
            aria-label={isCustom ? `Custom colour ${v}` : "Custom colour"}
            title="Custom colour"
            onClick={() => custom.current?.click()}
            className={cn("relative grid place-items-center overflow-hidden rounded-full border border-dashed ring-offset-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", SIZES[size], isCustom && "border-solid ring-2 ring-foreground/80")}
            style={isCustom ? { background: v } : { background: "conic-gradient(from 0deg, oklch(0.7 0.2 0), oklch(0.8 0.2 90), oklch(0.75 0.2 180), oklch(0.7 0.2 270), oklch(0.7 0.2 360))" }}
          >
            {isCustom ? <Check className="size-1/2 text-white drop-shadow" strokeWidth={3} /> : <Plus className="size-1/2 text-white drop-shadow" strokeWidth={3} />}
          </button>
          <input ref={custom} type="color" tabIndex={-1} aria-hidden className="sr-only" value={/^#[0-9a-f]{6}$/i.test(v ?? "") ? v : "#6366f1"} onChange={(e) => setV(e.target.value)} />
        </>
      )}
    </div>
  );
}
