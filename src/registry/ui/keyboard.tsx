"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export interface KeyboardProps {
  /**
   * Lights keys as they're pressed anywhere on the page.
   * @default true
   */
  listen?: boolean;
  /** Keys (KeyboardEvent.code values, like "KeyK" or "MetaLeft") to show as held, e.g. to teach a shortcut. */
  highlight?: string[];
  /** Called when a key is clicked. */
  onKeyClick?: (code: string) => void;
  /** Extra classes for the root element. */
  className?: string;
}

type K = { code: string; label: string; sub?: string; w?: number; align?: "left" | "right" };
const L = (s: string) => s.split("").map((c) => ({ code: /[a-z]/i.test(c) ? `Key${c.toUpperCase()}` : `Digit${c}`, label: c.toUpperCase() }));
const ROWS: K[][] = [
  [{ code: "Backquote", label: "`", sub: "~" }, ...L("1234567890"), { code: "Minus", label: "-", sub: "_" }, { code: "Equal", label: "=", sub: "+" }, { code: "Backspace", label: "delete", w: 1.5, align: "right" }],
  [{ code: "Tab", label: "tab", w: 1.5, align: "left" }, ...L("qwertyuiop"), { code: "BracketLeft", label: "[", sub: "{" }, { code: "BracketRight", label: "]", sub: "}" }, { code: "Backslash", label: "\\", sub: "|" }],
  [{ code: "CapsLock", label: "caps lock", w: 1.75, align: "left" }, ...L("asdfghjkl"), { code: "Semicolon", label: ";", sub: ":" }, { code: "Quote", label: "'", sub: '"' }, { code: "Enter", label: "return", w: 1.75, align: "right" }],
  [{ code: "ShiftLeft", label: "shift", w: 2.25, align: "left" }, ...L("zxcvbnm"), { code: "Comma", label: ",", sub: "<" }, { code: "Period", label: ".", sub: ">" }, { code: "Slash", label: "/", sub: "?" }, { code: "ShiftRight", label: "shift", w: 2.25, align: "right" }],
];
const BOTTOM: K[] = [
  { code: "Fn", label: "fn" },
  { code: "ControlLeft", label: "control", sub: "⌃" },
  { code: "AltLeft", label: "option", sub: "⌥" },
  { code: "MetaLeft", label: "command", sub: "⌘", w: 1.25 },
  { code: "Space", label: "", w: 5 },
  { code: "MetaRight", label: "command", sub: "⌘", w: 1.25 },
  { code: "AltRight", label: "option", sub: "⌥" },
];

/**
 * A realistic laptop keyboard that lights up keys as you type, or holds down the keys of a
 * shortcut you want to teach. Scales to its container.
 */
export function Keyboard({ listen = true, highlight = [], onKeyClick, className }: KeyboardProps) {
  const [down, setDown] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (!listen) return;
    const on = (e: KeyboardEvent) => setDown((s) => new Set(s).add(e.code));
    const off = (e: KeyboardEvent) =>
      setDown((s) => {
        const n = new Set(s);
        n.delete(e.code);
        // macOS doesn't send keyup for other keys while ⌘ is held.
        if (e.key === "Meta") n.clear();
        return n;
      });
    const clear = () => setDown(new Set());
    window.addEventListener("keydown", on);
    window.addEventListener("keyup", off);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", on);
      window.removeEventListener("keyup", off);
      window.removeEventListener("blur", clear);
    };
  }, [listen]);

  const key = (k: K, extra?: string) => {
    const on = down.has(k.code) || highlight.includes(k.code);
    const small = k.label.length > 1;
    return (
      <button
        key={k.code}
        type="button"
        tabIndex={-1}
        onClick={() => onKeyClick?.(k.code)}
        className={cn(
          "relative flex h-full min-w-0 flex-col rounded-[0.35em] border border-black/5 bg-gradient-to-b from-[oklch(0.99_0_0)] to-[oklch(0.95_0_0)] px-[0.4em] py-[0.3em] text-[oklch(0.3_0_0)] shadow-[0_0.12em_0_oklch(0.8_0_0),0_0.15em_0.3em_rgb(0_0_0/0.12)] transition-[transform,box-shadow,background] duration-75 dark:border-white/5 dark:from-[oklch(0.27_0_0)] dark:to-[oklch(0.22_0_0)] dark:text-[oklch(0.85_0_0)] dark:shadow-[0_0.12em_0_oklch(0.12_0_0),0_0.15em_0.3em_rgb(0_0_0/0.4)]",
          on && "translate-y-[0.1em] !bg-none !bg-primary !text-primary-foreground shadow-[0_0.02em_0_oklch(0.5_0_0)]",
          small ? (k.align === "right" ? "items-end justify-end" : k.align === "left" ? "items-start justify-end" : "items-center justify-end") : "items-center justify-center",
          extra
        )}
        style={{ flex: `${k.w ?? 1} 1 0` }}
      >
        {k.sub && <span className={cn("leading-none", small ? "text-[0.95em]" : "text-[0.7em] opacity-60")}>{k.sub}</span>}
        <span className={cn("leading-none", small ? "text-[0.6em]" : "text-[0.95em]")}>{k.label}</span>
      </button>
    );
  };

  return (
    <div className={cn("w-full max-w-3xl [container-type:inline-size]", className)} aria-hidden>
      <div className="grid gap-[0.35em] rounded-[1em] border bg-[oklch(0.9_0_0)] p-[0.5em] text-[calc(100cqw/42)] shadow-inner dark:bg-[oklch(0.15_0_0)]">
        {ROWS.map((row, i) => (
          <div key={i} className="flex h-[2.6em] gap-[0.35em]">
            {row.map((k) => key(k))}
          </div>
        ))}
        <div className="flex h-[2.6em] gap-[0.35em]">
          {BOTTOM.map((k) => key(k))}
          <div className="grid gap-[0.35em]" style={{ flex: "3.1 1 0", gridTemplateColumns: "1fr 1fr 1fr" }}>
            <div className="row-span-2 pt-[1.3em]">{key({ code: "ArrowLeft", label: "◀" }, "h-[1.3em]")}</div>
            <div className="grid grid-rows-2 gap-[0.1em]">
              {key({ code: "ArrowUp", label: "▲" }, "text-[0.8em]")}
              {key({ code: "ArrowDown", label: "▼" }, "text-[0.8em]")}
            </div>
            <div className="row-span-2 pt-[1.3em]">{key({ code: "ArrowRight", label: "▶" }, "h-[1.3em]")}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
