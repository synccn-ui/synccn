"use client";

import type * as React from "react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, Code, GripVertical, Heading1, Heading2, Heading3, Lightbulb, List, ListOrdered, ListTodo, Minus, Pilcrow, Plus, Quote } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export type BlockType = "paragraph" | "heading1" | "heading2" | "heading3" | "bulleted" | "numbered" | "todo" | "quote" | "code" | "callout" | "divider";

export interface Block {
  id: string;
  type: BlockType;
  /** Plain text. Inline **bold**, _italic_ and `code` are kept as markdown markers. */
  text: string;
  /** Whether a todo block is ticked. */
  checked?: boolean;
}

export interface BlockEditorProps {
  /** Controlled blocks. */
  value?: Block[];
  /** Initial blocks when uncontrolled. Defaults to one empty paragraph. */
  defaultValue?: Block[];
  /** Called with every block after each change. */
  onChange?: (blocks: Block[]) => void;
  /** Shown in the focused empty paragraph. */
  placeholder?: string;
  /** Show the blocks without letting anyone edit them. */
  readOnly?: boolean;
  /**
   * Accessible name for the editor.
   * @default "Document editor"
   */
  "aria-label"?: string;
  /** Extra classes for the root element. */
  className?: string;
}

interface TypeInfo {
  label: string;
  hint: string;
  icon: LucideIcon;
  keywords: string;
  /** Markdown shortcut shown in the slash menu. */
  md?: string;
  placeholder: string;
}

const TYPES: Record<BlockType, TypeInfo> = {
  paragraph: { label: "Text", hint: "Plain paragraph", icon: Pilcrow, keywords: "paragraph plain p", placeholder: "" },
  heading1: { label: "Heading 1", hint: "Big section heading", icon: Heading1, keywords: "h1 title", md: "#", placeholder: "Heading 1" },
  heading2: { label: "Heading 2", hint: "Medium section heading", icon: Heading2, keywords: "h2 subtitle", md: "##", placeholder: "Heading 2" },
  heading3: { label: "Heading 3", hint: "Small section heading", icon: Heading3, keywords: "h3", md: "###", placeholder: "Heading 3" },
  bulleted: { label: "Bulleted list", hint: "A simple bulleted list", icon: List, keywords: "ul unordered bullet", md: "-", placeholder: "List" },
  numbered: { label: "Numbered list", hint: "A list with numbering", icon: ListOrdered, keywords: "ol ordered number", md: "1.", placeholder: "List" },
  todo: { label: "To-do list", hint: "Track tasks with a checkbox", icon: ListTodo, keywords: "todo task checkbox check", md: "[]", placeholder: "To-do" },
  quote: { label: "Quote", hint: "Capture a quote", icon: Quote, keywords: "blockquote citation", md: ">", placeholder: "Quote" },
  code: { label: "Code", hint: "A code snippet", icon: Code, keywords: "snippet pre", md: "```", placeholder: "Code" },
  callout: { label: "Callout", hint: "Make a note stand out", icon: Lightbulb, keywords: "note info tip", placeholder: "Callout" },
  divider: { label: "Divider", hint: "Split sections with a line", icon: Minus, keywords: "hr line separator rule", md: "---", placeholder: "" },
};
const ORDER = Object.keys(TYPES) as BlockType[];
const LIST = new Set<BlockType>(["bulleted", "numbered", "todo"]);

const TEXT: Record<BlockType, string> = {
  paragraph: "text-[15px] leading-7",
  heading1: "text-2xl leading-9 font-semibold tracking-tight sm:text-[1.75rem] sm:leading-10",
  heading2: "text-xl leading-8 font-semibold tracking-tight",
  heading3: "text-[17px] leading-7 font-semibold",
  bulleted: "text-[15px] leading-7",
  numbered: "text-[15px] leading-7",
  todo: "text-[15px] leading-7",
  quote: "border-l-[3px] border-foreground/70 pl-4 text-[15px] leading-7",
  code: "rounded-lg border bg-muted/60 p-3 font-mono text-[13px] leading-6",
  callout: "rounded-lg border bg-muted/50 p-3 text-[15px] leading-7",
  divider: "text-[15px] leading-7",
};
const SPACE: Partial<Record<BlockType, string>> = {
  heading1: "pt-6 first:pt-0",
  heading2: "pt-5 first:pt-0",
  heading3: "pt-3 first:pt-0",
  code: "py-1.5",
  callout: "py-1.5",
  quote: "py-1",
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const newId = () => `b-${Math.random().toString(36).slice(2, 10)}`;
const make = (type: BlockType, text = "", checked?: boolean): Block => ({ id: newId(), type, text, ...(type === "todo" ? { checked: !!checked } : {}) });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Turns blocks into GitHub-flavoured markdown. Callouts become `> [!NOTE]` alerts. */
export function blocksToMarkdown(blocks: Block[]): string {
  let out = "";
  let n = 0;
  let prev: BlockType | null = null;
  for (const b of blocks) {
    n = b.type === "numbered" ? (prev === "numbered" ? n + 1 : 1) : 0;
    const indent = (t: string, pad: string) => t.replace(/\n/g, `\n${pad}`);
    const quote = (t: string) => t.split("\n").map((l) => `> ${l}`.trimEnd()).join("\n");
    const fence = b.text.includes("```") ? "~~~" : "```";
    const line =
      b.type === "heading1" ? `# ${b.text.replace(/\n/g, " ")}`
      : b.type === "heading2" ? `## ${b.text.replace(/\n/g, " ")}`
      : b.type === "heading3" ? `### ${b.text.replace(/\n/g, " ")}`
      : b.type === "bulleted" ? `- ${indent(b.text, "  ")}`
      : b.type === "numbered" ? `${n}. ${indent(b.text, "   ")}`
      : b.type === "todo" ? `- [${b.checked ? "x" : " "}] ${indent(b.text, "  ")}`
      : b.type === "quote" ? quote(b.text)
      : b.type === "callout" ? `> [!NOTE]\n${quote(b.text)}`
      : b.type === "code" ? `${fence}\n${b.text}\n${fence}`
      : b.type === "divider" ? "---"
      : b.text.replace(/\n/g, "  \n");
    if (prev !== null) out += LIST.has(b.type) && LIST.has(prev) ? "\n" : "\n\n";
    out += line;
    prev = b.type;
  }
  return out;
}

const LINE_RULES: [RegExp, BlockType, boolean?][] = [
  [/^### /, "heading3"],
  [/^## /, "heading2"],
  [/^# /, "heading1"],
  [/^[-*+] \[ \] /, "todo"],
  [/^[-*+] \[x\] /i, "todo", true],
  [/^\[ ?\] /, "todo"],
  [/^\[x\] /i, "todo", true],
  [/^[-*+] /, "bulleted"],
  [/^\d+[.)] /, "numbered"],
  [/^> ?/, "quote"],
];

/** Turns markdown (or plain text) into blocks, one per line, with fenced code kept together. */
export function markdownToBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const out: Block[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = line.match(/^\s*(```|~~~)/);
    if (fence) {
      const body: string[] = [];
      while (++i < lines.length && !lines[i].trim().startsWith(fence[1])) body.push(lines[i]);
      out.push(make("code", body.join("\n")));
      continue;
    }
    if (/^> \[!\w+\]\s*$/.test(line)) {
      const body: string[] = [];
      while (i + 1 < lines.length && lines[i + 1].startsWith(">")) body.push(lines[++i].replace(/^> ?/, ""));
      out.push(make("callout", body.join("\n")));
      continue;
    }
    if (!line.trim()) continue;
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      out.push(make("divider"));
      continue;
    }
    const rule = LINE_RULES.find(([re]) => re.test(line));
    const text = rule ? line.replace(rule[0], "") : line;
    const last = out[out.length - 1];
    if (rule?.[1] === "quote" && last?.type === "quote") last.text += `\n${text}`;
    else out.push(make(rule?.[1] ?? "paragraph", text, rule?.[2]));
  }
  return out;
}

/** The block a typed prefix turns a paragraph into, such as "## " or "[] ". */
function shortcutFor(prefix: string): { type: BlockType; checked?: boolean } | null {
  if (prefix === "```") return { type: "code" };
  if (prefix === "---") return { type: "divider" };
  if (!prefix.endsWith(" ")) return null;
  const p = prefix.slice(0, -1);
  if (p === "#") return { type: "heading1" };
  if (p === "##") return { type: "heading2" };
  if (p === "###") return { type: "heading3" };
  if (p === "-" || p === "*" || p === "+") return { type: "bulleted" };
  if (/^\d+\.$/.test(p)) return { type: "numbered" };
  if (p === "[]" || p === "[ ]") return { type: "todo" };
  if (p === "[x]") return { type: "todo", checked: true };
  if (p === ">") return { type: "quote" };
  return null;
}

// ---------- caret helpers (plain-text offsets inside one block) ----------
function offsetIn(el: HTMLElement, node: Node, offset: number) {
  const r = document.createRange();
  r.selectNodeContents(el);
  r.setEnd(node, offset);
  return r.toString().length;
}
function getSel(el: HTMLElement): { start: number; end: number } | null {
  const s = window.getSelection();
  if (!s || !s.rangeCount) return null;
  const r = s.getRangeAt(0);
  if (!el.contains(r.startContainer) || !el.contains(r.endContainer)) return null;
  return { start: offsetIn(el, r.startContainer, r.startOffset), end: offsetIn(el, r.endContainer, r.endOffset) };
}
function pointAt(el: HTMLElement, offset: number): [Node, number] {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let left = offset;
  let last: Text | null = null;
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
    if (left <= n.length) return [n, left];
    left -= n.length;
    last = n;
  }
  return last ? [last, last.length] : [el, 0];
}
function setSel(el: HTMLElement, start: number, end = start) {
  const s = window.getSelection();
  if (!s) return;
  const r = document.createRange();
  const [a, ao] = pointAt(el, start);
  const [b, bo] = pointAt(el, end);
  r.setStart(a, ao);
  r.setEnd(b, bo);
  s.removeAllRanges();
  s.addRange(r);
}
function caretRect(): DOMRect | null {
  const s = window.getSelection();
  if (!s || !s.rangeCount) return null;
  const r = s.getRangeAt(0).cloneRange();
  r.collapse(true);
  return r.getClientRects()[0] ?? null;
}
/** Whether the caret sits on the first and/or last visual line of the block. */
function caretLines(el: HTMLElement): { first: boolean; last: boolean } {
  const text = el.textContent ?? "";
  const sel = getSel(el);
  const c = caretRect();
  if (!c || !sel) return { first: !sel || sel.start === 0, last: !sel || sel.start === text.length };
  const er = el.getBoundingClientRect();
  const lh = parseFloat(getComputedStyle(el).lineHeight) || 24;
  return { first: c.top - er.top < lh * 0.75, last: er.bottom - c.bottom < lh * 0.75 };
}
function caretAt(x: number, y: number): { node: Node; offset: number } | null {
  const d = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  if (d.caretPositionFromPoint) {
    const p = d.caretPositionFromPoint(x, y);
    return p ? { node: p.offsetNode, offset: p.offset } : null;
  }
  const r = d.caretRangeFromPoint?.(x, y);
  return r ? { node: r.startContainer, offset: r.startOffset } : null;
}

/** A contentEditable that React never re-renders the children of, so the caret survives typing. */
function Editable({ text, editable, elRef, ...props }: { text: string; editable: boolean; elRef?: (el: HTMLDivElement | null) => void } & React.HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const [html] = useState(() => esc(text));
  useLayoutEffect(() => {
    const el = ref.current!;
    if ((el.textContent ?? "") !== text) el.textContent = text;
  }, [text]);
  return (
    <div
      {...props}
      ref={(el) => {
        ref.current = el;
        elRef?.(el);
      }}
      contentEditable={editable ? "plaintext-only" : false}
      suppressContentEditableWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

type Focus = { id: string; at: number | "start" | "end"; end?: number };
type Slash = { id: string; start: number; query: string; active: number };

const FALLBACK: Block[] = [{ id: "b-empty", type: "paragraph", text: "" }];

/**
 * A Notion-style block editor: each line is a block you can turn into a heading, list, to-do,
 * quote, code or callout with "/" or markdown shortcuts, and drag to reorder.
 */
export function BlockEditor({ value, defaultValue, onChange, placeholder = "Type '/' for commands", readOnly = false, "aria-label": ariaLabel = "Document editor", className }: BlockEditorProps) {
  const [blocks, setBlocks] = useControllable({ value, defaultValue: defaultValue ?? FALLBACK, onChange });
  const list = blocks.length ? blocks : FALLBACK;
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [slash, setSlash] = useState<Slash | null>(null);
  const [menuPos, setMenuPos] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const [drag, setDrag] = useState<{ id: string; y0: number; over: number | null; moved: boolean } | null>(null);
  const [live, setLive] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLElement>());
  const pending = useRef<Focus | null>(null);
  const composing = useRef(false);
  const past = useRef<{ blocks: Block[]; focus: Focus | null }[]>([]);
  const future = useRef<{ blocks: Block[]; focus: Focus | null }[]>([]);
  const lastType = useRef({ t: 0, id: "" });
  const uid = useId();

  const getEl = (id: string) => els.current.get(id) ?? null;
  const where = (): Focus | null => {
    const a = document.activeElement as HTMLElement | null;
    const id = a?.dataset?.blockId;
    if (!id) return null;
    return { id, at: a!.isContentEditable ? (getSel(a!)?.start ?? 0) : 0 };
  };

  /** Applies a change, records undo history (typing is grouped into bursts) and queues where the caret goes. */
  const commit = (next: Block[], focus?: Focus | null, typingIn?: string) => {
    const now = Date.now();
    if (!typingIn || now - lastType.current.t > 800 || lastType.current.id !== typingIn) {
      past.current.push({ blocks: list, focus: where() });
      if (past.current.length > 200) past.current.shift();
    }
    lastType.current = typingIn ? { t: now, id: typingIn } : { t: 0, id: "" };
    future.current = [];
    pending.current = focus ?? null;
    setBlocks(next);
  };
  const history = (dir: "undo" | "redo") => {
    const from = dir === "undo" ? past.current : future.current;
    const to = dir === "undo" ? future.current : past.current;
    const snap = from.pop();
    if (!snap) return;
    to.push({ blocks: list, focus: where() });
    lastType.current = { t: 0, id: "" };
    setSlash(null);
    const target = snap.focus && snap.blocks.some((b) => b.id === snap.focus!.id) ? snap.focus : null;
    pending.current = target;
    setBlocks(snap.blocks);
  };

  const announce = (msg: string) => setLive(msg);

  // Place the caret after React has synced block text.
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    const el = getEl(p.id);
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView?.({ block: "nearest" });
    if (!el.isContentEditable) return;
    const len = (el.textContent ?? "").length;
    const s = p.at === "end" ? len : p.at === "start" ? 0 : Math.min(p.at, len);
    setSel(el, s, p.end != null ? Math.min(p.end, len) : s);
  });

  // Position the slash menu under the "/" (or above it when there's no room).
  useLayoutEffect(() => {
    if (!slash) return setMenuPos(null);
    const el = getEl(slash.id);
    const rootEl = root.current;
    if (!el || !rootEl) return;
    let rect: DOMRect | null = null;
    try {
      const r = document.createRange();
      const [a, ao] = pointAt(el, slash.start);
      const [b, bo] = pointAt(el, slash.start + 1);
      r.setStart(a, ao);
      r.setEnd(b, bo);
      rect = r.getBoundingClientRect();
    } catch {
      /* fall back to the block */
    }
    if (!rect || (!rect.width && !rect.height)) rect = el.getBoundingClientRect();
    const rr = rootEl.getBoundingClientRect();
    const left = Math.min(Math.max(0, rect.left - rr.left), Math.max(0, rr.width - 264));
    const below = window.innerHeight - rect.bottom;
    if (below < 320 && rect.top > below) setMenuPos({ left, bottom: rr.bottom - rect.top + 6 });
    else setMenuPos({ left, top: rect.bottom - rr.top + 6 });
  }, [slash?.id, slash?.start]); // eslint-disable-line react-hooks/exhaustive-deps

  const matches = useMemo(() => {
    if (!slash) return [];
    const words = slash.query.toLowerCase().split(/\s+/).filter(Boolean);
    return ORDER.filter((t) => {
      const hay = `${TYPES[t].label} ${TYPES[t].keywords}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [slash?.query]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = !!slash && matches.length > 0 && !!menuPos;
  const active = slash ? Math.min(slash.active, Math.max(0, matches.length - 1)) : 0;

  useEffect(() => {
    if (open) document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, uid]);

  const replace = (id: string, ...withBlocks: Block[]) => list.flatMap((b) => (b.id === id ? withBlocks : [b]));
  const patch = (id: string, p: Partial<Block>) => list.map((b) => (b.id === id ? { ...b, ...p } : b));

  /** Moves focus to a neighbouring block, keeping the caret's horizontal position when it can. */
  const goTo = (id: string, edge: "start" | "end", x?: number) => {
    const el = getEl(id);
    if (!el) return;
    el.focus();
    if (!el.isContentEditable) return;
    const len = (el.textContent ?? "").length;
    if (x != null && len) {
      const er = el.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 24;
      const p = caretAt(clamp(x, er.left + 1, er.right - 1), edge === "end" ? er.bottom - lh / 2 : er.top + lh / 2);
      if (p && el.contains(p.node)) return setSel(el, offsetIn(el, p.node, p.offset));
    }
    setSel(el, edge === "end" ? len : 0);
  };

  const choose = (t: BlockType) => {
    if (!slash) return;
    const b = list.find((x) => x.id === slash.id);
    if (!b) return setSlash(null);
    const text = getEl(b.id)?.textContent ?? b.text;
    const rest = text.slice(0, slash.start) + text.slice(slash.start + 1 + slash.query.length);
    setSlash(null);
    announce(`Turned into ${TYPES[t].label}`);
    if (t === "divider") {
      const p = make("paragraph");
      const next = rest.trim() ? replace(b.id, { ...b, text: rest }, make("divider"), p) : replace(b.id, { id: b.id, type: "divider", text: "" }, p);
      return commit(next, { id: p.id, at: 0 });
    }
    commit(patch(b.id, { type: t, text: rest, checked: t === "todo" ? false : undefined }), { id: b.id, at: slash.start });
  };

  const onInput = (b: Block, e: React.FormEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const text = el.textContent ?? "";
    const inputType = (e.nativeEvent as InputEvent).inputType ?? "";
    if (composing.current) return commit(patch(b.id, { text }), undefined, b.id);
    const caret = getSel(el)?.start ?? text.length;
    const inserting = !inputType.startsWith("delete") && !inputType.startsWith("history");

    if (b.type === "paragraph" && inserting) {
      const sc = shortcutFor(text.slice(0, caret));
      if (sc) {
        const rest = text.slice(caret);
        setSlash(null);
        announce(`Turned into ${TYPES[sc.type].label}`);
        if (sc.type === "divider") {
          const p = make("paragraph", rest);
          return commit(replace(b.id, { id: b.id, type: "divider", text: "" }, p), { id: p.id, at: 0 });
        }
        return commit(patch(b.id, { type: sc.type, text: rest, checked: sc.type === "todo" ? !!sc.checked : undefined }), { id: b.id, at: 0 });
      }
    }

    let s = slash && slash.id === b.id ? slash : null;
    if (!s && inserting && b.type !== "code" && text[caret - 1] === "/" && (caret === 1 || /\s/.test(text[caret - 2]))) s = { id: b.id, start: caret - 1, query: "", active: 0 };
    else if (s) {
      const q = text.slice(s.start + 1, caret);
      const any = ORDER.some((t) => q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => `${TYPES[t].label} ${TYPES[t].keywords}`.toLowerCase().includes(w)));
      if (caret <= s.start || text[s.start] !== "/" || q.length > 24 || (/\s/.test(q) && !any)) s = null;
      else s = { ...s, query: q, active: 0 };
    }
    setSlash(s);
    commit(patch(b.id, { text }), undefined, b.id);
  };

  const split = (b: Block, i: number, text: string, sel: { start: number; end: number }) => {
    const isList = LIST.has(b.type);
    if (isList && !text) {
      announce("Turned into Text");
      return commit(patch(b.id, { type: "paragraph", checked: undefined }), { id: b.id, at: 0 });
    }
    const nextType: BlockType = isList ? b.type : "paragraph";
    if (sel.start === 0 && sel.end === 0 && text) {
      const nb = make(nextType);
      return commit([...list.slice(0, i), nb, ...list.slice(i)], { id: b.id, at: 0 });
    }
    const nb = make(nextType, text.slice(sel.end));
    commit([...list.slice(0, i), { ...b, text: text.slice(0, sel.start) }, nb, ...list.slice(i + 1)], { id: nb.id, at: 0 });
  };

  const insertText = (b: Block, text: string, sel: { start: number; end: number }, str: string) =>
    commit(patch(b.id, { text: text.slice(0, sel.start) + str + text.slice(sel.end) }), { id: b.id, at: sel.start + str.length });

  const wrap = (b: Block, text: string, sel: { start: number; end: number }, m: string) => {
    const { start, end } = sel;
    const inner = text.slice(start, end);
    if (text.slice(start - m.length, start) === m && text.slice(end, end + m.length) === m) {
      return commit(patch(b.id, { text: text.slice(0, start - m.length) + inner + text.slice(end + m.length) }), { id: b.id, at: start - m.length, end: end - m.length });
    }
    if (inner.length >= m.length * 2 && inner.startsWith(m) && inner.endsWith(m)) {
      return commit(patch(b.id, { text: text.slice(0, start) + inner.slice(m.length, -m.length) + text.slice(end) }), { id: b.id, at: start, end: end - m.length * 2 });
    }
    commit(patch(b.id, { text: text.slice(0, start) + m + inner + m + text.slice(end) }), { id: b.id, at: start + m.length, end: end + m.length });
  };

  const move = (i: number, to: number) => {
    if (to < 0 || to >= list.length || to === i) return;
    const next = [...list];
    const [x] = next.splice(i, 1);
    next.splice(to, 0, x);
    const f = where();
    commit(next, f && f.id === x.id ? f : { id: x.id, at: "end" });
    announce(`Moved to position ${to + 1} of ${list.length}`);
  };

  const remove = (i: number, focusPrev = true) => {
    const b = list[i];
    const prev = list[i - 1];
    const nextB = list[i + 1];
    const rest = list.filter((x) => x.id !== b.id);
    const target = focusPrev ? (prev ?? nextB) : (nextB ?? prev);
    if (!rest.length) {
      const p = make("paragraph");
      return commit([p], { id: p.id, at: 0 });
    }
    commit(rest, target ? { id: target.id, at: target === prev ? "end" : "start" } : null);
  };

  /** Keys shared by text blocks and dividers. Returns true when handled. */
  const commonKeys = (e: React.KeyboardEvent<HTMLElement>, i: number) => {
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && !e.altKey && (k === "z" || k === "y")) {
      e.preventDefault();
      history(k === "y" || e.shiftKey ? "redo" : "undo");
      return true;
    }
    if (mod && e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      move(i, i + (e.key === "ArrowUp" ? -1 : 1));
      return true;
    }
    return false;
  };

  const onKeyDown = (b: Block, i: number, e: React.KeyboardEvent<HTMLDivElement>) => {
    if (composing.current || e.nativeEvent.isComposing || e.keyCode === 229) return;
    const el = e.currentTarget;
    const text = el.textContent ?? "";
    const mod = e.ctrlKey || e.metaKey;
    if (slash?.id === b.id) {
      if (open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        const d = e.key === "ArrowDown" ? 1 : -1;
        return setSlash({ ...slash, active: (active + d + matches.length) % matches.length });
      }
      if (open && (e.key === "Enter" || e.key === "Tab") && !e.shiftKey) {
        e.preventDefault();
        return choose(matches[active]);
      }
      if (e.key === "Escape") {
        e.preventDefault();
        return setSlash(null);
      }
    }
    if (commonKeys(e, i)) return;
    const sel = getSel(el) ?? { start: text.length, end: text.length };
    const collapsed = sel.start === sel.end;
    const k = e.key.toLowerCase();

    if (mod && !e.shiftKey && !e.altKey && b.type !== "code" && (k === "b" || k === "i" || k === "e")) {
      e.preventDefault();
      return wrap(b, text, sel, k === "b" ? "**" : k === "i" ? "_" : "`");
    }
    if (mod && e.key === "Enter" && b.type === "todo") {
      e.preventDefault();
      return commit(patch(b.id, { checked: !b.checked }), { id: b.id, at: sel.start });
    }

    const prev = list[i - 1];
    const next = list[i + 1];
    switch (e.key) {
      case "Enter": {
        e.preventDefault();
        if (b.type === "code" && !e.shiftKey && !mod) {
          // Enter on an empty last line leaves the code block.
          if (collapsed && sel.start === text.length && text.endsWith("\n")) {
            const p = make("paragraph");
            return commit([...list.slice(0, i), { ...b, text: text.slice(0, -1) }, p, ...list.slice(i + 1)], { id: p.id, at: 0 });
          }
          return insertText(b, text, sel, "\n");
        }
        if (b.type === "code" && mod) {
          const p = make("paragraph");
          return commit([...list.slice(0, i + 1), p, ...list.slice(i + 1)], { id: p.id, at: 0 });
        }
        if (e.shiftKey) return insertText(b, text, sel, "\n");
        return split(b, i, text, sel);
      }
      case "Backspace": {
        if (sel.start !== 0 || sel.end !== 0) return;
        e.preventDefault();
        if (b.type !== "paragraph") {
          announce("Turned into Text");
          return commit(patch(b.id, { type: "paragraph", checked: undefined }), { id: b.id, at: 0 });
        }
        if (!prev) return;
        if (prev.type === "divider") return commit(list.filter((x) => x.id !== prev.id), { id: b.id, at: 0 });
        const at = prev.text.length;
        return commit(replace(b.id).map((x) => (x.id === prev.id ? { ...x, text: x.text + text } : x)), { id: prev.id, at });
      }
      case "Delete": {
        if (!collapsed || sel.start !== text.length || !next) return;
        e.preventDefault();
        if (next.type === "divider") return commit(list.filter((x) => x.id !== next.id), { id: b.id, at: sel.start });
        return commit(replace(next.id).map((x) => (x.id === b.id ? { ...x, text: text + next.text } : x)), { id: b.id, at: sel.start });
      }
      case "ArrowUp":
      case "ArrowDown": {
        if (e.shiftKey || mod || e.altKey || !collapsed) return;
        const up = e.key === "ArrowUp";
        const target = up ? prev : next;
        if (!target || !caretLines(el)[up ? "first" : "last"]) return;
        e.preventDefault();
        return goTo(target.id, up ? "end" : "start", caretRect()?.left);
      }
      case "ArrowLeft":
        if (collapsed && sel.start === 0 && prev && !e.shiftKey) {
          e.preventDefault();
          goTo(prev.id, "end");
        }
        return;
      case "ArrowRight":
        if (collapsed && sel.start === text.length && next && !e.shiftKey) {
          e.preventDefault();
          goTo(next.id, "start");
        }
        return;
    }
  };

  const onDividerKey = (i: number, e: React.KeyboardEvent<HTMLDivElement>) => {
    if (commonKeys(e, i)) return;
    const prev = list[i - 1];
    const next = list[i + 1];
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      remove(i, e.key === "Backspace");
    } else if (e.key === "Enter") {
      e.preventDefault();
      const p = make("paragraph");
      commit([...list.slice(0, i + 1), p, ...list.slice(i + 1)], { id: p.id, at: 0 });
    } else if ((e.key === "ArrowUp" || e.key === "ArrowLeft") && prev) {
      e.preventDefault();
      goTo(prev.id, "end");
    } else if ((e.key === "ArrowDown" || e.key === "ArrowRight") && next) {
      e.preventDefault();
      goTo(next.id, "start");
    }
  };

  const onPaste = (b: Block, i: number, e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (readOnly) return;
    const raw = e.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n");
    if (!raw) return;
    const el = e.currentTarget;
    const text = el.textContent ?? "";
    const sel = getSel(el) ?? { start: text.length, end: text.length };
    setSlash(null);
    if (b.type === "code" || !raw.trim().includes("\n")) return insertText(b, text, sel, b.type === "code" ? raw : raw.trim() ? raw.replace(/\n+$/, "") : raw);
    const before = text.slice(0, sel.start);
    const after = text.slice(sel.end);
    const parsed = markdownToBlocks(raw);
    if (!parsed.length) return;
    let head: Block;
    let rest: Block[];
    if (!before && b.type === "paragraph") [head, rest] = [{ ...parsed[0], id: b.id }, parsed.slice(1)];
    else if (parsed[0].type === "paragraph") [head, rest] = [{ ...b, text: before + parsed[0].text }, parsed.slice(1)];
    else [head, rest] = [{ ...b, text: before }, parsed];
    let focus: Focus;
    if (!rest.length) {
      focus = { id: head.id, at: head.text.length };
      head = { ...head, text: head.text + after };
    } else {
      const last = rest[rest.length - 1];
      if (last.type === "divider") {
        const p = make("paragraph", after);
        rest = [...rest, p];
        focus = { id: p.id, at: 0 };
      } else {
        focus = { id: last.id, at: last.text.length };
        rest = [...rest.slice(0, -1), { ...last, text: last.text + after }];
      }
    }
    commit([...list.slice(0, i), head, ...rest, ...list.slice(i + 1)], focus);
    announce(`Pasted ${rest.length + 1} blocks`);
  };

  const addAfter = (i: number) => {
    const b = list[i];
    if (b.type === "paragraph" && !b.text) {
      commit(patch(b.id, { text: "/" }), { id: b.id, at: 1 });
      return setSlash({ id: b.id, start: 0, query: "", active: 0 });
    }
    const nb = make("paragraph", "/");
    commit([...list.slice(0, i + 1), nb, ...list.slice(i + 1)], { id: nb.id, at: 1 });
    setSlash({ id: nb.id, start: 0, query: "", active: 0 });
  };

  // ---------- drag to reorder ----------
  const dragOver = (y: number) => {
    const rows = [...(listRef.current?.querySelectorAll<HTMLElement>("[data-row-id]") ?? [])];
    for (let k = 0; k < rows.length; k++) {
      const r = rows[k].getBoundingClientRect();
      if (y < r.top + r.height / 2) return k;
    }
    return rows.length;
  };
  const endDrag = (cancel: boolean) => {
    if (!drag) return;
    const from = list.findIndex((b) => b.id === drag.id);
    setDrag(null);
    if (cancel || from < 0) return;
    if (!drag.moved) return goTo(drag.id, "end");
    if (drag.over == null) return;
    const to = drag.over > from ? drag.over - 1 : drag.over;
    move(from, to);
  };

  let num = 0;
  const dragFrom = drag ? list.findIndex((b) => b.id === drag.id) : -1;
  const showLine = (k: number) => !!drag?.moved && drag.over === k && k !== dragFrom && k !== dragFrom + 1;
  const iconBtn = "grid size-6 place-items-center rounded-md text-muted-foreground/70 transition-colors hover:bg-accent hover:text-foreground";

  return (
    <div
      ref={root}
      role="group"
      aria-label={ariaLabel}
      aria-roledescription="block editor"
      aria-describedby={readOnly ? undefined : `${uid}-help`}
      className={cn("relative w-full rounded-2xl border bg-card py-6 pl-9 pr-5 text-card-foreground sm:pl-16 sm:pr-8", className)}
    >
      {!readOnly && (
        <p id={`${uid}-help`} className="sr-only">
          Each line is a block. Type slash for block types, or markdown like # or - followed by a space. Ctrl+Shift+Up or Down moves a block.
        </p>
      )}
      <div ref={listRef} className="grid">
        {list.map((b, i) => {
          num = b.type === "numbered" ? num + 1 : 0;
          const info = TYPES[b.type];
          const focused = focusedId === b.id;
          const empty = !b.text;
          const ph = b.type === "paragraph" ? (focused || (list.length === 1 && !readOnly) ? placeholder : "") : info.placeholder;
          const showPh = empty && !!ph && !readOnly;
          const offset = b.type === "code" || b.type === "callout" ? "top-3" : "top-0";
          const menuHere = open && slash?.id === b.id;
          return (
            <div
              key={b.id}
              data-row-id={b.id}
              className={cn("group/row relative flex", SPACE[b.type] ?? "py-px", drag?.id === b.id && drag.moved && "opacity-40")}
            >
              {showLine(i) && <span aria-hidden className="absolute inset-x-0 -top-px h-0.5 rounded-full bg-primary" />}
              {i === list.length - 1 && showLine(i + 1) && <span aria-hidden className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary" />}
              <div className={cn("relative flex min-w-0 flex-1 items-start gap-2", TEXT[b.type])}>
                {!readOnly && (
                  <div
                    aria-hidden
                    className={cn(
                      "absolute right-full mr-1 flex h-[1lh] items-center opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 sm:mr-2",
                      offset,
                      b.type === "quote" && "mr-2 sm:mr-3",
                      drag?.id === b.id && "opacity-100"
                    )}
                  >
                    <button type="button" tabIndex={-1} title="Insert a block below" onPointerDown={(e) => e.preventDefault()} onClick={() => addAfter(i)} className={cn(iconBtn, "hidden sm:grid")}>
                      <Plus className="size-4" />
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      title="Drag to move"
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.preventDefault();
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setSlash(null);
                        setDrag({ id: b.id, y0: e.clientY, over: null, moved: false });
                      }}
                      onPointerMove={(e) => {
                        if (!drag || drag.id !== b.id) return;
                        if (!drag.moved && Math.abs(e.clientY - drag.y0) < 4) return;
                        setDrag({ ...drag, moved: true, over: dragOver(e.clientY) });
                      }}
                      onPointerUp={() => endDrag(false)}
                      onPointerCancel={() => endDrag(true)}
                      onKeyDown={(e) => e.key === "Escape" && endDrag(true)}
                      className={cn(iconBtn, "cursor-grab touch-none active:cursor-grabbing")}
                    >
                      <GripVertical className="size-4" />
                    </button>
                  </div>
                )}

                {b.type === "bulleted" && (
                  <span aria-hidden className="flex h-[1lh] w-5 shrink-0 items-center justify-center">
                    <span className="size-1.5 rounded-full bg-foreground/80" />
                  </span>
                )}
                {b.type === "numbered" && (
                  <span aria-hidden className="flex h-[1lh] min-w-5 shrink-0 items-center justify-end tabular-nums text-muted-foreground">
                    {num}.
                  </span>
                )}
                {b.type === "todo" && (
                  <span className="flex h-[1lh] shrink-0 items-center">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={!!b.checked}
                      aria-label={b.text ? `Done: ${b.text}` : "Done"}
                      disabled={readOnly}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => commit(patch(b.id, { checked: !b.checked }))}
                      className={cn(
                        "grid size-4 place-items-center rounded border border-input bg-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        b.checked && "border-primary bg-primary text-primary-foreground"
                      )}
                    >
                      {b.checked && <Check className="size-3" strokeWidth={3} />}
                    </button>
                  </span>
                )}
                {b.type === "callout" && (
                  <span aria-hidden className="flex h-[1lh] shrink-0 items-center text-primary">
                    <Lightbulb className="size-4" />
                  </span>
                )}

                {b.type === "divider" ? (
                  <div
                    ref={(el) => {
                      if (el) els.current.set(b.id, el);
                      else els.current.delete(b.id);
                    }}
                    data-block-id={b.id}
                    role="img"
                    aria-label="Divider"
                    tabIndex={readOnly ? undefined : 0}
                    onKeyDown={(e) => onDividerKey(i, e)}
                    onPointerDown={(e) => !readOnly && (e.preventDefault(), e.currentTarget.focus())}
                    className="flex h-[1lh] flex-1 cursor-default items-center rounded-md outline-none focus-visible:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <hr className="w-full border-border" />
                  </div>
                ) : (
                  <div className="relative min-w-0 flex-1">
                    <Editable
                      text={b.text}
                      editable={!readOnly}
                      elRef={(el) => {
                        if (el) els.current.set(b.id, el);
                        else els.current.delete(b.id);
                      }}
                      data-block-id={b.id}
                      role="textbox"
                      aria-multiline="true"
                      aria-label={info.label === "Text" ? "Text block" : info.label}
                      aria-readonly={readOnly || undefined}
                      aria-placeholder={showPh ? ph : undefined}
                      aria-controls={menuHere ? `${uid}-menu` : undefined}
                      aria-activedescendant={menuHere ? `${uid}-opt-${active}` : undefined}
                      aria-autocomplete={readOnly ? undefined : "list"}
                      spellCheck={b.type !== "code"}
                      onInput={(e) => onInput(b, e)}
                      onKeyDown={(e) => onKeyDown(b, i, e)}
                      onPaste={(e) => onPaste(b, i, e)}
                      onFocus={() => setFocusedId(b.id)}
                      onBlur={() => {
                        setFocusedId((f) => (f === b.id ? null : f));
                        if (slash?.id === b.id) setSlash(null);
                      }}
                      onCompositionStart={() => (composing.current = true)}
                      onCompositionEnd={(e) => {
                        composing.current = false;
                        const text = e.currentTarget.textContent ?? "";
                        if (text !== b.text) commit(patch(b.id, { text }), undefined, b.id);
                      }}
                      className={cn(
                        "min-h-[1lh] whitespace-pre-wrap break-words outline-none after:content-['\\200b']",
                        b.type === "todo" && b.checked && "text-muted-foreground line-through decoration-muted-foreground/60",
                        b.type === "quote" && "italic text-foreground/90",
                        readOnly ? "cursor-default" : "cursor-text"
                      )}
                    />
                    {showPh && (
                      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 select-none truncate text-muted-foreground/60">
                        {ph}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!readOnly && (
        <div
          aria-hidden
          className="h-10 cursor-text"
          onPointerDown={(e) => {
            e.preventDefault();
            const last = list[list.length - 1];
            if (last.type === "paragraph" && !last.text) return goTo(last.id, "end");
            const p = make("paragraph");
            commit([...list, p], { id: p.id, at: 0 });
          }}
        />
      )}

      {open && slash && menuPos && (
        <div
          className="absolute z-30 w-64 animate-in overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg"
          style={{ left: menuPos.left, top: menuPos.top, bottom: menuPos.bottom }}
        >
          <p className="px-3 pb-1 pt-2 text-[11px] font-medium text-muted-foreground">{slash.query ? `Results for "${slash.query}"` : "Turn into"}</p>
          <ul id={`${uid}-menu`} role="listbox" aria-label="Block types" className="max-h-72 overflow-y-auto overscroll-contain p-1 pt-0">
            {matches.map((t, k) => {
              const ti = TYPES[t];
              return (
                <li
                  key={t}
                  id={`${uid}-opt-${k}`}
                  role="option"
                  aria-selected={k === active}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    choose(t);
                  }}
                  onPointerEnter={() => setSlash({ ...slash, active: k })}
                  className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5", k === active && "bg-accent")}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-md border bg-background text-muted-foreground">
                    <ti.icon className="size-4" aria-hidden />
                  </span>
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate text-sm font-medium">{ti.label}</span>
                    <span className="truncate text-xs text-muted-foreground">{ti.hint}</span>
                  </span>
                  {ti.md && <kbd className="shrink-0 rounded border bg-muted px-1 font-mono text-[10px] text-muted-foreground">{ti.md}</kbd>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <span className="sr-only" aria-live="polite">
        {live}
      </span>
    </div>
  );
}
