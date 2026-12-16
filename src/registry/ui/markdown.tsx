"use client";

import type * as React from "react";
import { createElement, Fragment, useMemo } from "react";
import { Info, Lightbulb, MessageSquareWarning, OctagonAlert, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/registry/ui/code-block";
import { Prose } from "@/registry/ui/prose";

/** Elements the renderer creates, each of which can be swapped through `components`. */
export type MarkdownTag =
  | "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  | "p" | "a" | "img" | "strong" | "em" | "del" | "code" | "br" | "hr"
  | "blockquote" | "ul" | "ol" | "li" | "input"
  | "table" | "thead" | "tbody" | "tr" | "th" | "td";

export type MarkdownCalloutKind = "note" | "tip" | "important" | "warning" | "caution";

export interface MarkdownCodeBlockProps {
  /** The word after the opening fence, such as `tsx`. Empty when there isn't one. */
  language: string;
  /** The code inside the fence. */
  code: string;
  /** True while the closing fence hasn't arrived yet, for example mid-stream. */
  open: boolean;
}

export interface MarkdownCalloutProps {
  /** Which GitHub alert it is: `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]`. */
  kind: MarkdownCalloutKind;
  /** Text after the marker on the same line, if any. */
  title?: string;
  /** The rendered body. */
  children?: React.ReactNode;
}

/**
 * Replacement renderers, like react-markdown. Keys are tag names and receive the same props
 * the default element would; `codeBlock` and `callout` replace fenced code and GitHub alerts.
 */
export type MarkdownComponents = { [K in MarkdownTag]?: React.ElementType } & {
  /** Renders fenced code. Defaults to CodeBlock. */
  codeBlock?: React.ComponentType<MarkdownCodeBlockProps>;
  /** Renders `> [!NOTE]` style alerts. */
  callout?: React.ComponentType<MarkdownCalloutProps>;
};

export interface MarkdownProps {
  /** The Markdown source. It can be partial, such as an answer that is still streaming in. */
  children: string;
  /** Replacement renderers for any element, plus `codeBlock` and `callout`. */
  components?: MarkdownComponents;
  /**
   * Wraps the output in Prose for typography. Turn off to style the elements yourself.
   * @default true
   */
  prose?: boolean;
  /**
   * Adds a "#" link to each heading that appears on hover and focus.
   * @default false
   */
  anchors?: boolean;
  /**
   * Prefix for heading ids, so two documents on one page don't share ids.
   * @default ""
   */
  idPrefix?: string;
  /**
   * Turns every single line break into a `<br>`, the way chat messages usually expect.
   * @default false
   */
  breaks?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

/* ------------------------------------------------------------------ blocks */

type Align = "left" | "center" | "right" | null;

type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; lang: string; code: string; open: boolean }
  | { type: "quote"; children: Block[] }
  | { type: "callout"; kind: MarkdownCalloutKind; title?: string; children: Block[] }
  | { type: "list"; ordered: boolean; start: number; tight: boolean; items: { checked: boolean | null; children: Block[] }[] }
  | { type: "table"; align: Align[]; head: string[]; rows: string[][] }
  | { type: "hr" };

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)/;
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const HR = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const QUOTE = /^ {0,3}>[ ]?/;
const ITEM = /^( *)([-*+]|\d{1,9}[.)])(?:([ \t]+)(.*)|$)/;
const DELIM = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const CALLOUT = /^\[!(note|tip|important|warning|caution)\][ \t]*(.*)$/i;

const isTableStart = (lines: string[], i: number) => lines[i].includes("|") && i + 1 < lines.length && DELIM.test(lines[i + 1]) && lines[i + 1].includes("-");

const startsBlock = (lines: string[], i: number) => {
  const l = lines[i];
  return FENCE.test(l) || HEADING.test(l) || HR.test(l) || QUOTE.test(l) || isTableStart(lines, i) || (ITEM.test(l) && !!ITEM.exec(l)?.[4]?.trim());
};

const splitRow = (row: string) => {
  let r = row.trim();
  if (r.startsWith("|")) r = r.slice(1);
  if (r.endsWith("|") && !r.endsWith("\\|")) r = r.slice(0, -1);
  return r.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
};

function parseList(lines: string[], start: number): [Block, number] {
  const first = ITEM.exec(lines[start])!;
  const base = first[1].length;
  const ordered = /\d/.test(first[2]);
  const bullet = ordered ? first[2].slice(-1) : first[2];
  const items: { checked: boolean | null; children: Block[] }[] = [];
  let tight = true;
  let gap = false;
  let i = start;
  while (i < lines.length) {
    const m = ITEM.exec(lines[i]);
    if (!m || m[1].length >= base + 2 || m[1].length < base) break;
    const mk = /\d/.test(m[2]) ? m[2].slice(-1) : m[2];
    if (/\d/.test(m[2]) !== ordered || mk !== bullet) break;
    // A blank line between two items of the same list makes it loose.
    if (gap) tight = false;
    const pad = m[3] ? (m[3].length > 4 ? 1 : m[3].length) : 1;
    const indent = m[1].length + m[2].length + pad;
    let text = m[3] && m[3].length > 4 ? " ".repeat(m[3].length - 1) + (m[4] ?? "") : (m[4] ?? "");
    let checked: boolean | null = null;
    const task = /^\[([ xX])\](?:[ \t]+|$)/.exec(text);
    if (task) {
      checked = task[1] !== " ";
      text = text.slice(task[0].length);
    }
    const body = [text];
    let blank = false;
    i++;
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) {
        blank = true;
        body.push("");
        i++;
        continue;
      }
      const ind = l.length - l.trimStart().length;
      if (ind >= indent) {
        body.push(l.slice(indent));
      } else if (ITEM.test(l) && ind >= base + 2) {
        // A nested list indented less than the content column still belongs to this item.
        body.push(l.slice(Math.min(ind, indent)));
      } else if (!blank && !ITEM.test(l) && !startsBlock(lines, i)) {
        body.push(l.trim()); // lazy continuation of the paragraph
      } else break;
      if (blank && body.length > 1) tight = false;
      blank = false;
      i++;
    }
    while (body.length && !body[body.length - 1].trim()) body.pop();
    gap = blank;
    items.push({ checked, children: parseBlocks(body) });
  }
  return [{ type: "list", ordered, start: ordered ? parseInt(first[2], 10) : 1, tight, items }, i];
}

function parseBlocks(lines: string[]): Block[] {
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = FENCE.exec(line);
    if (fence) {
      const mark = fence[1];
      const close = new RegExp(`^ {0,3}${mark[0] === "`" ? "`" : "~"}{${mark.length},}\\s*$`);
      const code: string[] = [];
      let open = true;
      for (i++; i < lines.length; i++) {
        if (close.test(lines[i])) {
          open = false;
          i++;
          break;
        }
        code.push(lines[i]);
      }
      out.push({ type: "code", lang: fence[2] ?? "", code: code.join("\n"), open });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      out.push({ type: "heading", level: heading[1].length, text: heading[2] ?? "" });
      i++;
      continue;
    }
    if (HR.test(line)) {
      out.push({ type: "hr" });
      i++;
      continue;
    }
    if (QUOTE.test(line)) {
      const inner: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i])) inner.push(lines[i++].replace(QUOTE, ""));
      const alert = CALLOUT.exec(inner[0]?.trim() ?? "");
      if (alert) {
        out.push({ type: "callout", kind: alert[1].toLowerCase() as MarkdownCalloutKind, title: alert[2] || undefined, children: parseBlocks(inner.slice(1)) });
      } else out.push({ type: "quote", children: parseBlocks(inner) });
      continue;
    }
    if (ITEM.test(line)) {
      const [list, next] = parseList(lines, i);
      out.push(list);
      i = next;
      continue;
    }
    if (isTableStart(lines, i)) {
      const head = splitRow(line);
      const align: Align[] = splitRow(lines[i + 1]).map((d) => (d.startsWith(":") && d.endsWith(":") ? "center" : d.endsWith(":") ? "right" : d.startsWith(":") ? "left" : null));
      const rows: string[][] = [];
      for (i += 2; i < lines.length && lines[i].trim() && !startsBlock(lines, i); i++) {
        const cells = splitRow(lines[i]);
        rows.push(head.map((_, c) => cells[c] ?? ""));
      }
      out.push({ type: "table", align: head.map((_, c) => align[c] ?? null), head, rows });
      continue;
    }
    const para = [line];
    for (i++; i < lines.length && lines[i].trim() && !startsBlock(lines, i); i++) para.push(lines[i]);
    out.push({ type: "paragraph", text: para.join("\n").trim() });
  }
  return out;
}

/* ------------------------------------------------------------------ inline */

type Inline =
  | { t: "text"; v: string }
  | { t: "code"; v: string }
  | { t: "strong" | "em" | "del"; c: Inline[] }
  | { t: "link"; href?: string; title?: string; c: Inline[] }
  | { t: "img"; src?: string; alt: string; title?: string }
  | { t: "br" };

const PUNCT = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", reg: "®", trade: "™", mdash: "—", ndash: "–", hellip: "…" };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] !== "#") return ENTITIES[e.toLowerCase()] ?? m;
    const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
  });

/** Only http(s), mailto and relative URLs survive, so `javascript:` and friends never render. */
function safeUrl(raw: string, allowMail = true): string | undefined {
  const url = raw.trim();
  const probe = url.replace(/[\u0000- \u007f]/g, "");
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(probe);
  if (!scheme) return url;
  const s = scheme[1].toLowerCase();
  return s === "http" || s === "https" || (allowMail && s === "mailto") ? url : undefined;
}

const isWord = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c);
const isSpace = (c: string | undefined) => !c || /\s/.test(c);

/** Index of the backtick run closing one of length n, or -1. */
function closeTicks(s: string, n: number, from: number): number {
  for (let k = from; k < s.length; k++) {
    if (s[k] !== "`") continue;
    let m = 1;
    while (s[k + m] === "`") m++;
    if (m === n) return k;
    k += m - 1;
  }
  return -1;
}

function findCloser(s: string, ch: string, len: number, from: number): number {
  for (let k = from; k < s.length; k++) {
    const c = s[k];
    if (c === "\\") {
      k++;
      continue;
    }
    if (c === "`") {
      let n = 1;
      while (s[k + n] === "`") n++;
      const end = closeTicks(s, n, k + n);
      k = end >= 0 ? end + n - 1 : k + n - 1;
      continue;
    }
    if (c !== ch) continue;
    let m = 1;
    while (s[k + m] === ch) m++;
    if (m === len && k > from && !isSpace(s[k - 1]) && (ch !== "_" || !isWord(s[k + m]))) return k;
    k += m - 1;
  }
  return -1;
}

interface LinkMatch {
  text: string;
  href: string;
  title?: string;
  end: number;
  partial?: boolean;
}

function matchLink(s: string, i: number): LinkMatch | null {
  let depth = 0;
  let close = -1;
  for (let k = i; k < s.length; k++) {
    if (s[k] === "\\") k++;
    else if (s[k] === "[") depth++;
    else if (s[k] === "]" && --depth === 0) {
      close = k;
      break;
    }
  }
  if (close < 0) return null;
  const text = s.slice(i + 1, close);
  if (s[close + 1] !== "(") return null;
  let k = close + 2;
  while (s[k] === " ") k++;
  let href = "";
  if (s[k] === "<") {
    const end = s.indexOf(">", k);
    if (end < 0) return { text, href: "", end: s.length, partial: true };
    href = s.slice(k + 1, end);
    k = end + 1;
  } else {
    let parens = 0;
    const startK = k;
    for (; k < s.length; k++) {
      const c = s[k];
      if (c === "\\") k++;
      else if (/\s/.test(c)) break;
      else if (c === "(") parens++;
      else if (c === ")") {
        if (parens === 0) break;
        parens--;
      }
    }
    href = s.slice(startK, k);
  }
  while (s[k] === " ") k++;
  let title: string | undefined;
  const q = s[k];
  if (q === '"' || q === "'" || q === "(") {
    const endQ = s.indexOf(q === "(" ? ")" : q, k + 1);
    if (endQ < 0) return { text, href, end: s.length, partial: true };
    title = s.slice(k + 1, endQ);
    k = endQ + 1;
    while (s[k] === " ") k++;
  }
  if (s[k] !== ")") return k >= s.length ? { text, href, end: s.length, partial: true } : null;
  return { text, href: href.replace(/\\(.)/g, "$1"), title, end: k + 1 };
}

const plain = (nodes: Inline[]): string =>
  nodes.map((n) => (n.t === "text" || n.t === "code" ? n.v : n.t === "img" ? n.alt : n.t === "br" ? " " : plain(n.c))).join("");

/**
 * Inline Markdown to nodes. With `auto`, anything left open at the very end (emphasis,
 * code, a half-written link) is closed instead of shown as raw syntax: that's what keeps a
 * streaming answer from flashing asterisks.
 */
function parseInline(s: string, auto: boolean, breaks: boolean, inLink = false): Inline[] {
  const out: Inline[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ t: "text", v: decode(buf) });
    buf = "";
  };
  let i = 0;
  while (i < s.length) {
    const ch = s[i];

    if (ch === "\\") {
      const nx = s[i + 1];
      if (nx === "\n") {
        flush();
        out.push({ t: "br" });
        i += 2;
        continue;
      }
      if (nx && PUNCT.test(nx)) {
        buf += nx;
        i += 2;
        continue;
      }
    }

    if (ch === "\n") {
      const hard = breaks || / {2,}$/.test(buf);
      buf = buf.replace(/[ \t]+$/, "");
      if (hard) {
        flush();
        out.push({ t: "br" });
      } else buf += "\n";
      i++;
      while (s[i] === " " || s[i] === "\t") i++;
      continue;
    }

    if (ch === "`") {
      let n = 1;
      while (s[i + n] === "`") n++;
      const end = closeTicks(s, n, i + n);
      if (end >= 0 || auto) {
        let v = (end >= 0 ? s.slice(i + n, end) : s.slice(i + n)).replace(/\n/g, " ");
        if (/^ .*[^ ].* $/.test(v)) v = v.slice(1, -1);
        flush();
        if (v) out.push({ t: "code", v });
        i = end >= 0 ? end + n : s.length;
        continue;
      }
      buf += s.slice(i, i + n);
      i += n;
      continue;
    }

    if ((ch === "[" || (ch === "!" && s[i + 1] === "[")) && !(inLink && ch === "[")) {
      const img = ch === "!";
      const m = matchLink(s, img ? i + 1 : i);
      if (m && (!m.partial || auto)) {
        flush();
        const kids = parseInline(m.text, false, breaks, true);
        if (m.partial) out.push(...(img ? [] : kids));
        else if (img) out.push({ t: "img", src: safeUrl(m.href, false), alt: plain(kids), title: m.title });
        else out.push({ t: "link", href: safeUrl(m.href), title: m.title, c: kids });
        i = m.end;
        continue;
      }
    }

    if (ch === "<" && !inLink) {
      const m = /^<((?:https?:\/\/|mailto:)[^\s<>]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)>/i.exec(s.slice(i));
      if (m) {
        flush();
        const v = m[1];
        out.push({ t: "link", href: /^(https?:|mailto:)/i.test(v) ? v : `mailto:${v}`, c: [{ t: "text", v: v.replace(/^mailto:/i, "") }] });
        i += m[0].length;
        continue;
      }
    }

    if ((ch === "h" || ch === "w") && !inLink && !isWord(s[i - 1])) {
      const m = /^(?:https?:\/\/|www\.)[^\s<]+/i.exec(s.slice(i));
      if (m) {
        let url = m[0].replace(/[.,:;!?'"*_~]+$/, "");
        while (url.endsWith(")") && (url.match(/\(/g)?.length ?? 0) < (url.match(/\)/g)?.length ?? 0)) url = url.slice(0, -1);
        if (url.length > 8 || /^www\.\w/.test(url)) {
          flush();
          out.push({ t: "link", href: /^www\./i.test(url) ? `https://${url}` : url, c: [{ t: "text", v: url }] });
          i += url.length;
          continue;
        }
      }
    }

    if (ch === "*" || ch === "_" || ch === "~") {
      let n = 1;
      while (s[i + n] === ch) n++;
      const next = s[i + n];
      if (auto && next === undefined) {
        i += n; // a dangling marker at the end of a stream: hide it until its text arrives
        continue;
      }
      const canOpen = !isSpace(next) && n <= 3 && (ch !== "_" || !isWord(s[i - 1])) && (ch !== "~" || n === 2);
      if (canOpen) {
        const end = findCloser(s, ch, n, i + n);
        // Only auto-close a marker that clearly opens something, so `5*3` mid-stream stays as typed.
        const inner = end >= 0 ? s.slice(i + n, end) : auto && (n >= 2 || !isWord(s[i - 1])) ? s.slice(i + n) : null;
        if (inner != null) {
          flush();
          const kids = parseInline(inner, end < 0, breaks, inLink);
          if (ch === "~") out.push({ t: "del", c: kids });
          else if (n === 1) out.push({ t: "em", c: kids });
          else if (n === 2) out.push({ t: "strong", c: kids });
          else out.push({ t: "strong", c: [{ t: "em", c: kids }] });
          i = end >= 0 ? end + n : s.length;
          continue;
        }
      }
      buf += s.slice(i, i + n);
      i += n;
      continue;
    }

    buf += ch;
    i++;
  }
  flush();
  return out;
}

/* ------------------------------------------------------------------ render */

const calloutStyles: Record<MarkdownCalloutKind, { label: string; icon: React.ElementType; box: string; tint: string }> = {
  note: { label: "Note", icon: Info, box: "border-primary/30 bg-brand-soft", tint: "text-primary" },
  tip: { label: "Tip", icon: Lightbulb, box: "border-success/30 bg-success/8", tint: "text-success" },
  important: { label: "Important", icon: MessageSquareWarning, box: "border-primary/30 bg-primary/5", tint: "text-primary" },
  warning: { label: "Warning", icon: TriangleAlert, box: "border-warning/40 bg-warning/10", tint: "text-amber-600 dark:text-warning" },
  caution: { label: "Caution", icon: OctagonAlert, box: "border-destructive/30 bg-destructive/8", tint: "text-destructive" },
};

function DefaultCallout({ kind, title, children }: MarkdownCalloutProps) {
  const s = calloutStyles[kind];
  const Icon = s.icon;
  return (
    <div role="note" aria-label={title || s.label} className={cn("rounded-xl border px-4 py-3 text-sm leading-relaxed", s.box)}>
      <p className={cn("flex items-center gap-2 font-semibold", s.tint)}>
        <Icon className="size-4 shrink-0" aria-hidden />
        {title || s.label}
      </p>
      {children && <div className="mt-1.5 text-foreground/85 [&>*+*]:mt-2">{children}</div>}
    </div>
  );
}

function DefaultCodeBlock({ language, code }: MarkdownCodeBlockProps) {
  return <CodeBlock files={[{ name: language || "text", code }]} lineNumbers={false} />;
}

interface Ctx {
  c: MarkdownComponents;
  breaks: boolean;
  anchors: boolean;
  idPrefix: string;
  slugs: Map<string, number>;
}

function h(ctx: Ctx, tag: MarkdownTag, props: Record<string, unknown>, children?: React.ReactNode) {
  return createElement((ctx.c[tag] ?? tag) as React.ElementType, props, children);
}

function slug(ctx: Ctx, text: string) {
  const base =
    text
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}\s_-]/gu, "")
      .replace(/\s+/g, "-") || "section";
  const n = ctx.slugs.get(base) ?? 0;
  ctx.slugs.set(base, n + 1);
  return ctx.idPrefix + (n ? `${base}-${n}` : base);
}

function renderInline(nodes: Inline[], ctx: Ctx, key: string): React.ReactNode[] {
  return nodes.map((n, i) => {
    const k = `${key}.${i}`;
    switch (n.t) {
      case "text":
        return n.v;
      case "code":
        return h(ctx, "code", { key: k }, n.v);
      case "br":
        return h(ctx, "br", { key: k });
      case "img":
        return n.src ? h(ctx, "img", { key: k, src: n.src, alt: n.alt, title: n.title, loading: "lazy", className: "inline max-w-full rounded-lg" }) : n.alt;
      case "link": {
        const kids = renderInline(n.c, ctx, k);
        if (!n.href) return <Fragment key={k}>{kids}</Fragment>;
        const external = /^https?:/i.test(n.href);
        return h(ctx, "a", { key: k, href: n.href, title: n.title, ...(external && { target: "_blank", rel: "noopener noreferrer" }) }, kids);
      }
      default:
        return h(ctx, n.t, { key: k }, renderInline(n.c, ctx, k));
    }
  });
}

function renderBlocks(blocks: Block[], ctx: Ctx, last: boolean, key: string, tight = false): React.ReactNode[] {
  return blocks.map((b, bi) => {
    const k = `${key}.${bi}`;
    const end = last && bi === blocks.length - 1;
    switch (b.type) {
      case "paragraph": {
        const kids = renderInline(parseInline(b.text, end, ctx.breaks), ctx, k);
        return tight ? <Fragment key={k}>{kids}</Fragment> : h(ctx, "p", { key: k }, kids);
      }
      case "heading": {
        const nodes = parseInline(b.text, end, ctx.breaks);
        const text = plain(nodes);
        const id = slug(ctx, text);
        return h(ctx, `h${b.level}` as MarkdownTag, { key: k, id, className: "group scroll-mt-20" }, [
          ...renderInline(nodes, ctx, k),
          ctx.anchors && (
            <a
              key="anchor"
              href={`#${id}`}
              aria-label={`Link to section: ${text}`}
              className="ml-2 rounded-sm font-normal text-muted-foreground! no-underline! opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring"
            >
              #
            </a>
          ),
        ]);
      }
      case "code": {
        const Code = ctx.c.codeBlock ?? DefaultCodeBlock;
        return <Code key={k} language={b.lang} code={b.code} open={b.open} />;
      }
      case "quote":
        return h(ctx, "blockquote", { key: k }, renderBlocks(b.children, ctx, end, k));
      case "callout": {
        const Callout = ctx.c.callout ?? DefaultCallout;
        return (
          <Callout key={k} kind={b.kind} title={b.title}>
            {b.children.length ? renderBlocks(b.children, ctx, end, k) : null}
          </Callout>
        );
      }
      case "hr":
        return h(ctx, "hr", { key: k });
      case "table":
        return (
          <div key={k} role="region" aria-label="Table" tabIndex={0} className="overflow-x-auto rounded-sm focus-visible:outline-2 focus-visible:outline-ring">
            {h(ctx, "table", {}, [
              h(ctx, "thead", { key: "h" }, h(ctx, "tr", {}, b.head.map((c, ci) => h(ctx, "th", { key: ci, scope: "col", style: b.align[ci] ? { textAlign: b.align[ci] } : undefined }, renderInline(parseInline(c, false, false), ctx, `${k}.h${ci}`))))),
              b.rows.length > 0 &&
                h(
                  ctx,
                  "tbody",
                  { key: "b" },
                  b.rows.map((r, ri) => h(ctx, "tr", { key: ri }, r.map((c, ci) => h(ctx, "td", { key: ci, style: b.align[ci] ? { textAlign: b.align[ci] } : undefined }, renderInline(parseInline(c, end && ri === b.rows.length - 1, false), ctx, `${k}.${ri}.${ci}`)))))
                ),
            ])}
          </div>
        );
      case "list": {
        const tasks = b.items.every((it) => it.checked !== null);
        return h(
          ctx,
          b.ordered ? "ol" : "ul",
          { key: k, start: b.ordered && b.start !== 1 ? b.start : undefined, className: tasks ? "contains-task-list" : undefined },
          b.items.map((it, ii) => {
            const ik = `${k}.${ii}`;
            const kids = renderBlocks(it.children, ctx, end && ii === b.items.length - 1, ik, b.tight);
            if (it.checked === null) return h(ctx, "li", { key: ik }, kids);
            const label = it.children[0]?.type === "paragraph" ? plain(parseInline(it.children[0].text, false, false)) : undefined;
            return h(ctx, "li", { key: ik, className: "task-list-item flex list-none items-start gap-2" }, [
              h(ctx, "input", { key: "c", type: "checkbox", checked: it.checked, disabled: true, readOnly: true, "aria-label": label, className: "mt-[0.45em] size-3.5 shrink-0 accent-primary" }),
              <div key="t" className={cn("min-w-0 flex-1", it.checked && "text-muted-foreground line-through decoration-muted-foreground/50")}>
                {kids}
              </div>,
            ]);
          })
        );
      }
    }
  });
}

// Prose styles every <code>, <ul> and <th>; these undo that for code blocks, task lists and table cells.
const RESETS =
  "[&_pre_code]:rounded-none [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[length:inherit] [&_ul.contains-task-list]:list-none [&_ul.contains-task-list]:pl-1 [&_th]:pr-4 [&_td]:pr-4 [&_th]:align-bottom [&_td]:align-top [&_img]:my-2";

/**
 * Safe Markdown to React with no dependencies and no raw HTML: headings, lists, tasks, tables,
 * code, callouts and links. It copes with half-finished input, so it can render AI answers as they stream.
 */
export function Markdown({ children, components, prose = true, anchors = false, idPrefix = "", breaks = false, className }: MarkdownProps) {
  const nodes = useMemo(() => {
    const lines = children.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
    const ctx: Ctx = { c: components ?? {}, breaks, anchors, idPrefix, slugs: new Map() };
    return renderBlocks(parseBlocks(lines), ctx, true, "b");
  }, [children, components, breaks, anchors, idPrefix]);

  if (!prose) return <div className={cn("[&>*+*]:mt-4", className)}>{nodes}</div>;
  return <Prose className={cn(RESETS, className)}>{nodes}</Prose>;
}
