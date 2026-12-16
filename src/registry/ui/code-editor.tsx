"use client";

import type * as React from "react";
import { useMemo, useRef } from "react";
import { highlight } from "sugar-high";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface CodeEditorProps {
  /** Controlled code. */
  value?: string;
  /** Initial code when uncontrolled. */
  defaultValue?: string;
  /** Called on every change. */
  onValueChange?: (value: string) => void;
  /** File name shown in the header. */
  filename?: string;
  /**
   * Spaces per indent.
   * @default 2
   */
  tabSize?: number;
  /**
   * Shows line numbers.
   * @default true
   */
  lineNumbers?: boolean;
  /** Read only. */
  readOnly?: boolean;
  /** Accessible name. Defaults to the file name. */
  "aria-label"?: string;
  /**
   * Height of the editing area in pixels.
   * @default 260
   */
  height?: number;
  /** Extra classes for the root element. */
  className?: string;
}

const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'", "`": "`" };

/**
 * A lightweight code editor for snippets, config and examples: syntax highlighting as you
 * type, line numbers, Tab and Shift+Tab indenting, auto-indent on Enter and bracket pairs.
 * A plain textarea underneath, so it's tiny and works with forms. For a full IDE, use Monaco.
 */
export function CodeEditor({ value, defaultValue = "", onValueChange, filename, tabSize = 2, lineNumbers = true, readOnly, "aria-label": ariaLabel, height = 260, className }: CodeEditorProps) {
  const [code, setCode] = useControllable({ value, defaultValue, onChange: onValueChange });
  const area = useRef<HTMLTextAreaElement>(null);
  const pre = useRef<HTMLPreElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const html = useMemo(() => highlight(code), [code]);
  const lines = code.split("\n").length;
  const indent = " ".repeat(tabSize);

  const edit = (start: number, end: number, insert: string, caret: number, caretEnd = caret) => {
    const el = area.current!;
    el.focus();
    el.setSelectionRange(start, end);
    // execCommand keeps the browser's undo history; fall back to setting the value.
    if (!document.execCommand?.("insertText", false, insert)) setCode(code.slice(0, start) + insert + code.slice(end));
    requestAnimationFrame(() => el.setSelectionRange(caret, caretEnd));
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (readOnly) return;
    const el = e.currentTarget;
    const { selectionStart: s, selectionEnd: en } = el;
    const ls = code.lastIndexOf("\n", s - 1) + 1;
    if (e.key === "Tab") {
      e.preventDefault();
      const le = en > s && code[en - 1] === "\n" ? en - 1 : en;
      const block = code.slice(ls, le);
      if (e.shiftKey || s !== en) {
        const rows = block.split("\n");
        const out = rows.map((r) => (e.shiftKey ? r.replace(new RegExp(`^ {1,${tabSize}}`), "") : indent + r)).join("\n");
        const first = e.shiftKey ? -Math.min(tabSize, (rows[0].match(/^ */)?.[0].length ?? 0)) : tabSize;
        return edit(ls, le, out, Math.max(ls, s + first), le + (out.length - block.length));
      }
      return edit(s, en, indent, s + tabSize);
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const line = code.slice(ls, s);
      const lead = line.match(/^\s*/)![0];
      const opens = /[{[(]\s*$/.test(line);
      const closes = /^\s*[}\])]/.test(code.slice(s, code.indexOf("\n", s) === -1 ? undefined : code.indexOf("\n", s)));
      if (opens && closes) return edit(s, en, `\n${lead}${indent}\n${lead}`, s + 1 + lead.length + tabSize);
      return edit(s, en, `\n${lead}${opens ? indent : ""}`, s + 1 + lead.length + (opens ? tabSize : 0));
    }
    if (e.key in PAIRS && !e.metaKey && !e.ctrlKey) {
      const close = PAIRS[e.key];
      const sel = code.slice(s, en);
      const quote = close === e.key;
      if (sel || !quote || !/\w/.test(code[s - 1] ?? "")) {
        e.preventDefault();
        return edit(s, en, e.key + sel + close, s + 1, s + 1 + sel.length);
      }
    }
    if (Object.values(PAIRS).includes(e.key) && code[s] === e.key && s === en) {
      e.preventDefault();
      return el.setSelectionRange(s + 1, s + 1);
    }
    if (e.key === "Backspace" && s === en && PAIRS[code[s - 1]] === code[s]) {
      e.preventDefault();
      return edit(s - 1, s + 1, "", s - 1);
    }
  };

  const sync = () => {
    const el = area.current;
    if (!el) return;
    if (pre.current) {
      pre.current.scrollTop = el.scrollTop;
      pre.current.scrollLeft = el.scrollLeft;
    }
    if (gutter.current) gutter.current.scrollTop = el.scrollTop;
  };

  return (
    <div
      className={cn("w-full overflow-hidden rounded-xl border border-white/10 bg-[oklch(0.17_0_0)] text-[13px] text-[oklch(0.92_0_0)] focus-within:ring-3 focus-within:ring-ring/25", className)}
      style={
        {
          "--sh-class": "oklch(0.82 0.1 230)",
          "--sh-identifier": "oklch(0.93 0 0)",
          "--sh-sign": "oklch(0.62 0 0)",
          "--sh-property": "oklch(0.82 0.09 230)",
          "--sh-entity": "oklch(0.8 0.12 160)",
          "--sh-jsxliterals": "oklch(0.9 0 0)",
          "--sh-string": "oklch(0.82 0.09 150)",
          "--sh-keyword": "oklch(0.75 0.14 340)",
          "--sh-comment": "oklch(0.5 0 0)",
        } as React.CSSProperties
      }
    >
      {filename && (
        <div className="flex h-9 items-center justify-between border-b border-white/8 px-3.5 font-mono text-xs text-white/60">
          {filename}
          <span className="text-white/35">{lines} lines</span>
        </div>
      )}
      <div className="relative flex font-mono leading-[1.6]" style={{ height }}>
        {lineNumbers && (
          <div ref={gutter} aria-hidden className="shrink-0 select-none overflow-hidden border-r border-white/8 py-3 pl-3 pr-2.5 text-right tabular-nums text-white/30">
            {Array.from({ length: lines }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
        )}
        <div className="relative min-w-0 flex-1">
          <pre ref={pre} aria-hidden className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre p-3" style={{ tabSize }}>
            <code dangerouslySetInnerHTML={{ __html: `${html}\n` }} />
          </pre>
          <textarea
            ref={area}
            value={code}
            readOnly={readOnly}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={onKey}
            onScroll={sync}
            aria-label={ariaLabel ?? filename ?? "Code"}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            className="absolute inset-0 resize-none overflow-auto whitespace-pre bg-transparent p-3 text-transparent caret-white outline-none selection:bg-white/20"
            style={{ tabSize }}
          />
        </div>
      </div>
    </div>
  );
}
