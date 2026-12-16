"use client";

import type * as React from "react";
import { Fragment, useId, useLayoutEffect, useRef, useState } from "react";
import { Bold, Code, Heading2, Italic, Link2, List, ListOrdered, Quote } from "lucide-react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface MarkdownProps {
  /** Markdown text: headings, bold, italic, code, links, lists, quotes and fenced code. */
  children: string;
  /** Extra classes for the root element. */
  className?: string;
}

/** Inline markdown: `code`, **bold**, *italic*, ~~strike~~ and [links](https://…). */
function inline(text: string, key = 0): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*|_[^_\s][^_]*_)|(~~[^~]+~~)|(\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${i++}`;
    if (m[1]) out.push(<code key={k} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">{m[1].slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={k}>{inline(m[2].slice(2, -2), i)}</strong>);
    else if (m[3]) out.push(<em key={k}>{inline(m[3].slice(1, -1), i)}</em>);
    else if (m[4]) out.push(<del key={k}>{m[4].slice(2, -2)}</del>);
    else if (m[5]) {
      // Only http(s), mailto and relative links, so a pasted javascript: link can't run.
      const href = /^(https?:|mailto:|\/|#)/i.test(m[7]) ? m[7] : undefined;
      out.push(<a key={k} href={href} className="font-medium text-primary underline underline-offset-4" target={href?.startsWith("http") ? "_blank" : undefined} rel="noreferrer">{m[6]}</a>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/**
 * Renders a safe subset of markdown to React elements (never raw HTML), so it's fine for
 * text people type in. Good for comments, descriptions and AI answers.
 */
export function Markdown({ children, className }: MarkdownProps) {
  const lines = children.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  for (let i = 0; i < lines.length; ) {
    const line = lines[i];
    if (line.startsWith("```")) {
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) code.push(lines[i]);
      i++;
      blocks.push(<pre key={i} className="overflow-x-auto rounded-lg bg-muted p-3 font-mono text-[13px] leading-relaxed">{code.join("\n")}</pre>);
    } else if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^#+/)![0].length;
      const text = line.replace(/^#+\s/, "");
      const cls = ["", "text-xl font-semibold tracking-tight", "text-lg font-semibold tracking-tight", "text-base font-semibold"][level];
      blocks.push(level === 1 ? <h3 key={i} className={cls}>{inline(text, i)}</h3> : level === 2 ? <h4 key={i} className={cls}>{inline(text, i)}</h4> : <h5 key={i} className={cls}>{inline(text, i)}</h5>);
      i++;
    } else if (/^>\s?/.test(line)) {
      const q: string[] = [];
      for (; i < lines.length && /^>\s?/.test(lines[i]); i++) q.push(lines[i].replace(/^>\s?/, ""));
      blocks.push(<blockquote key={i} className="border-l-2 pl-3 text-muted-foreground">{inline(q.join(" "), i)}</blockquote>);
    } else if (/^\s*([-*]|\d+\.)\s/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items: string[] = [];
      for (; i < lines.length && /^\s*([-*]|\d+\.)\s/.test(lines[i]); i++) items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s/, ""));
      const L = ordered ? "ol" : "ul";
      blocks.push(<L key={i} className={cn("grid gap-1 pl-5", ordered ? "list-decimal" : "list-disc")}>{items.map((t, j) => <li key={j}>{t.startsWith("[ ] ") || t.startsWith("[x] ") ? <label className="-ml-5 inline-flex items-center gap-2"><input type="checkbox" readOnly checked={t[1] === "x"} className="accent-primary" />{inline(t.slice(4), j)}</label> : inline(t, j)}</li>)}</L>);
    } else if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push(<hr key={i} className="border-border" />);
      i++;
    } else if (!line.trim()) {
      i++;
    } else {
      const p: string[] = [];
      for (; i < lines.length && lines[i].trim() && !/^(#{1,3}\s|>|```|\s*([-*]|\d+\.)\s)/.test(lines[i]); i++) p.push(lines[i]);
      blocks.push(<p key={i}>{p.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l, j)}</Fragment>)}</p>);
    }
  }
  return <div className={cn("grid gap-3 text-sm leading-relaxed", className)}>{blocks}</div>;
}

export interface MarkdownEditorProps {
  /** Controlled markdown. */
  value?: string;
  /** Initial markdown when uncontrolled. */
  defaultValue?: string;
  /** Called on every change. */
  onValueChange?: (value: string) => void;
  /** Shown when empty. */
  placeholder?: string;
  /** Accessible name for the text area. */
  "aria-label"?: string;
  /**
   * Minimum height of the writing area in pixels.
   * @default 180
   */
  minHeight?: number;
  /** Extra classes for the root element. */
  className?: string;
}

type Wrap = { before: string; after?: string; line?: boolean; placeholder: string };
const ACTIONS: { label: string; icon: React.ElementType; keys?: string; wrap: Wrap }[] = [
  { label: "Heading", icon: Heading2, wrap: { before: "## ", line: true, placeholder: "Heading" } },
  { label: "Bold", icon: Bold, keys: "b", wrap: { before: "**", after: "**", placeholder: "bold text" } },
  { label: "Italic", icon: Italic, keys: "i", wrap: { before: "*", after: "*", placeholder: "italic text" } },
  { label: "Code", icon: Code, keys: "e", wrap: { before: "`", after: "`", placeholder: "code" } },
  { label: "Link", icon: Link2, keys: "k", wrap: { before: "[", after: "](https://)", placeholder: "link text" } },
  { label: "Quote", icon: Quote, wrap: { before: "> ", line: true, placeholder: "Quote" } },
  { label: "Bulleted list", icon: List, wrap: { before: "- ", line: true, placeholder: "Item" } },
  { label: "Numbered list", icon: ListOrdered, wrap: { before: "1. ", line: true, placeholder: "Item" } },
];

/**
 * A GitHub-style markdown box: write with a formatting toolbar and shortcuts (⌘B, ⌘I, ⌘E,
 * ⌘K), lists continue when you press Enter, and Preview shows the result.
 */
export function MarkdownEditor({ value, defaultValue = "", onValueChange, placeholder = "Write something…", "aria-label": ariaLabel = "Markdown", minHeight = 180, className }: MarkdownEditorProps) {
  const [text, setText] = useControllable({ value, defaultValue, onChange: onValueChange });
  const [tab, setTab] = useState<"write" | "preview">("write");
  const area = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  // Put the caret back right after React writes the new value, before the next keystroke.
  const pending = useRef<[number, number] | null>(null);
  useLayoutEffect(() => {
    if (!pending.current || !area.current) return;
    area.current.focus();
    area.current.setSelectionRange(...pending.current);
    pending.current = null;
  }, [text]);
  const replace = (start: number, end: number, insert: string, selStart: number, selEnd: number) => {
    pending.current = [selStart, selEnd];
    setText(text.slice(0, start) + insert + text.slice(end));
  };

  const apply = (w: Wrap) => {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    if (w.line) {
      const ls = text.lastIndexOf("\n", s - 1) + 1;
      const chunk = text.slice(ls, e) || w.placeholder;
      const lines = chunk.split("\n");
      const done = lines.every((l) => l.startsWith(w.before));
      const out = lines.map((l, n) => (done ? l.slice(w.before.length) : (w.before === "1. " ? `${n + 1}. ` : w.before) + l)).join("\n");
      return replace(ls, Math.max(e, ls + (text.slice(ls, e) ? chunk.length : 0)), out, ls, ls + out.length);
    }
    const sel = text.slice(s, e) || w.placeholder;
    const after = w.after ?? "";
    replace(s, e, w.before + sel + after, s + w.before.length, s + w.before.length + sel.length);
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
      const a = ACTIONS.find((x) => x.keys === e.key.toLowerCase());
      if (a) {
        e.preventDefault();
        apply(a.wrap);
      }
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      const el = e.currentTarget;
      const s = el.selectionStart;
      const ls = text.lastIndexOf("\n", s - 1) + 1;
      const line = text.slice(ls, s);
      const m = line.match(/^(\s*)([-*]|\d+\.|>)\s(\[[ x]\]\s)?/);
      if (!m) return;
      e.preventDefault();
      if (line.trim() === m[0].trim()) return replace(ls, s, "", ls, ls); // Empty item ends the list.
      const marker = /\d+\./.test(m[2]) ? `${parseInt(m[2], 10) + 1}.` : m[2];
      const insert = `\n${m[1]}${marker} ${m[3] ? "[ ] " : ""}`;
      replace(s, el.selectionEnd, insert, s + insert.length, s + insert.length);
    }
  };

  return (
    <div className={cn("w-full overflow-hidden rounded-xl border bg-background shadow-xs focus-within:ring-3 focus-within:ring-ring/20", className)}>
      <div className="flex items-center gap-1 border-b bg-muted/40 px-1.5 py-1">
        <div role="tablist" aria-label="Mode" className="flex">
          {(["write", "preview"] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} aria-controls={`${id}-${t}`} onClick={() => setTab(t)} className={cn("h-7 rounded-md px-2.5 text-xs font-medium capitalize transition-colors", tab === t ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {t}
            </button>
          ))}
        </div>
        {tab === "write" && (
          <div role="toolbar" aria-label="Formatting" className="ml-auto flex overflow-x-auto scrollbar-none">
            {ACTIONS.map((a) => (
              <button key={a.label} type="button" title={a.keys ? `${a.label} (⌘${a.keys.toUpperCase()})` : a.label} aria-label={a.label} onMouseDown={(e) => e.preventDefault()} onClick={() => apply(a.wrap)} className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
                <a.icon className="size-3.5" />
              </button>
            ))}
          </div>
        )}
      </div>
      {tab === "write" ? (
        <textarea
          id={`${id}-write`}
          ref={area}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          aria-label={ariaLabel}
          placeholder={placeholder}
          spellCheck
          className="block w-full resize-y bg-transparent p-3.5 font-mono text-[13px] leading-relaxed outline-none placeholder:text-muted-foreground"
          style={{ minHeight }}
        />
      ) : (
        <div id={`${id}-preview`} role="tabpanel" className="overflow-auto p-4" style={{ minHeight }}>
          {text.trim() ? <Markdown>{text}</Markdown> : <p className="text-sm text-muted-foreground">Nothing to preview</p>}
        </div>
      )}
    </div>
  );
}
