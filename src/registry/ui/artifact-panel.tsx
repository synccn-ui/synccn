"use client";

import type * as React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Download, Maximize2, Minimize2, X } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { useControllable, useEscape, useFocusTrap, useLockScroll } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/registry/ui/code-block";
import { CodeDiff } from "@/registry/ui/code-diff";
import { MarkdownLite } from "@/registry/ui/streaming-text";

export type ArtifactKind = "code" | "document" | "html" | "react";
export type ArtifactView = "preview" | "code" | "changes";

export interface ArtifactVersion {
  /** The artifact's source: code, HTML or Markdown-lite text. */
  content: string;
  /** Short note on what changed, shown as the version's tooltip. */
  label?: string;
}

export interface ArtifactPanelProps {
  /** Shown in the header. */
  title: string;
  /**
   * What the artifact is. Decides how the preview renders and the download type.
   * @default "code"
   */
  kind?: ArtifactKind;
  /** Every version, oldest first. The last one is the latest. */
  versions: ArtifactVersion[];
  /** Controlled version index, from 0. */
  version?: number;
  /**
   * Version shown first when uncontrolled. New versions are followed automatically.
   * @default the latest
   */
  defaultVersion?: number;
  /** Called with the version index to show. */
  onVersionChange?: (index: number) => void;
  /** True while the latest version is still being written. */
  streaming?: boolean;
  /**
   * Name used for downloads and the code tab.
   * @default the title, slugified, with an extension for the kind
   */
  filename?: string;
  /**
   * View shown first. Code artifacts have no preview, so they start on code.
   * @default "preview"
   */
  defaultView?: ArtifactView;
  /** Shows a close button. */
  onClose?: () => void;
  /** Custom preview, e.g. a live render for "react" or rich text for "document". Overrides the built-in preview. */
  children?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

const KIND: Record<ArtifactKind, { label: string; ext: string; mime: string }> = {
  code: { label: "Code", ext: "ts", mime: "text/plain" },
  document: { label: "Document", ext: "md", mime: "text/markdown" },
  html: { label: "HTML", ext: "html", mime: "text/html" },
  react: { label: "React", ext: "tsx", mime: "text/plain" },
};

const iconBtn =
  "grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "artifact";

/**
 * The canvas beside a chat where a generated artifact lives: preview, source and changes,
 * a version switcher, a live "Writing…" state, and copy, download, full screen and close.
 */
export function ArtifactPanel({ title, kind = "code", versions, version, defaultVersion, onVersionChange, streaming = false, filename, defaultView = "preview", onClose, children, className }: ArtifactPanelProps) {
  const total = versions.length;
  const [current, setCurrent] = useControllable({ value: version, defaultValue: defaultVersion ?? Math.max(0, total - 1), onChange: onVersionChange });
  const index = Math.min(Math.max(0, current), Math.max(0, total - 1));
  const hasPreview = kind !== "code" || children !== undefined;
  const [view, setView] = useState<ArtifactView>(hasPreview ? defaultView : "code");
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const uid = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Follow new versions when uncontrolled.
  const seen = useRef(total);
  useEffect(() => {
    if (total > seen.current && version === undefined) setCurrent(total - 1);
    seen.current = total;
  }, [total]); // eslint-disable-line react-hooks/exhaustive-deps

  useEscape(() => setExpanded(false), expanded);
  useLockScroll(expanded);
  const rootRef = useRef<HTMLElement>(null);
  useFocusTrap(rootRef, expanded);

  const item = versions[index];
  const prev = index > 0 ? versions[index - 1] : undefined;
  const content = item?.content ?? "";
  const isLatest = index === total - 1;
  const writing = streaming && isLatest;
  const name = filename ?? `${slug(title)}.${KIND[kind].ext}`;

  const tabs: { id: ArtifactView; label: string; disabled?: boolean }[] = [
    ...(hasPreview ? [{ id: "preview" as const, label: "Preview", disabled: writing }] : []),
    { id: "code", label: "Code" },
    ...(prev ? [{ id: "changes" as const, label: "Changes", disabled: writing }] : []),
  ];
  // While writing, the source is shown so the stream is visible; previews would reload on every chunk.
  let shown: ArtifactView = writing ? "code" : view;
  if (!tabs.some((t) => t.id === shown && !t.disabled)) shown = "code";

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const enabled = tabs.map((t, k) => (t.disabled ? -1 : k)).filter((k) => k >= 0);
    const pos = enabled.indexOf(i);
    const next = e.key === "Home" ? enabled[0] : e.key === "End" ? enabled[enabled.length - 1] : enabled[(pos + (e.key === "ArrowRight" ? 1 : -1) + enabled.length) % enabled.length];
    setView(tabs[next].id);
    tabRefs.current[next]?.focus();
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([content], { type: KIND[kind].mime }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
    {expanded && <div className="fixed inset-0 z-50 animate-fade bg-black/50" aria-hidden onClick={() => setExpanded(false)} />}
    <section
      ref={rootRef}
      aria-label={`${title} artifact`}
      role={expanded ? "dialog" : undefined}
      aria-modal={expanded || undefined}
      aria-busy={writing || undefined}
      className={cn(
        "flex min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card text-sm text-card-foreground shadow-sm",
        className,
        expanded && "fixed inset-2 z-50 h-auto max-h-none w-auto max-w-none animate-in shadow-2xl sm:inset-6"
      )}
    >
      <header className="flex min-w-0 items-center gap-2 border-b px-3 py-2">
        <div className="grid min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate font-medium">{title}</h2>
            <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{KIND[kind].label}</span>
          </div>
          <p className="h-4 text-xs text-muted-foreground" aria-live="polite">
            {writing ? (
              <span className="bg-[linear-gradient(90deg,var(--muted-foreground)_0%,var(--foreground)_50%,var(--muted-foreground)_100%)] bg-[length:200%_100%] bg-clip-text text-transparent motion-safe:animate-shimmer">Writing…</span>
            ) : (
              item?.label
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          <button type="button" className={iconBtn} aria-label={copied ? "Copied" : "Copy"} disabled={!content} onClick={async () => {
            if (await copyText(content)) {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }
          }}>
            {copied ? <Check className="text-success" /> : <Copy />}
          </button>
          <button type="button" className={iconBtn} aria-label={`Download ${name}`} disabled={!content || writing} onClick={download}>
            <Download />
          </button>
          <button type="button" className={cn(iconBtn, "hidden sm:grid")} aria-label={expanded ? "Exit full screen" : "Full screen"} aria-pressed={expanded} onClick={() => setExpanded((x) => !x)}>
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </button>
          {onClose && (
            <button type="button" className={iconBtn} aria-label="Close" onClick={onClose}>
              <X />
            </button>
          )}
        </div>
      </header>

      <div className="flex min-w-0 flex-wrap items-center gap-2 border-b px-3 py-1.5">
        <div role="tablist" aria-label="View" className="flex rounded-lg bg-muted p-0.5">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${t.id}`}
              aria-selected={shown === t.id}
              aria-controls={`${uid}-panel`}
              tabIndex={shown === t.id ? 0 : -1}
              disabled={t.disabled}
              onClick={() => setView(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-40",
                shown === t.id ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        {total > 1 && (
          <div className="ml-auto flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
            <button type="button" className={cn(iconBtn, "size-7")} aria-label="Previous version" disabled={index === 0} onClick={() => setCurrent(index - 1)}>
              <ChevronLeft />
            </button>
            <span aria-live="polite" title={item?.label}>
              v{index + 1} of {total}
            </span>
            <button type="button" className={cn(iconBtn, "size-7")} aria-label="Next version" disabled={isLatest} onClick={() => setCurrent(index + 1)}>
              <ChevronRight />
            </button>
            {isLatest && <span className="rounded-full bg-success/15 px-1.5 py-0.5 text-[11px] font-medium text-success">Latest</span>}
          </div>
        )}
      </div>

      <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${shown}`} className="relative min-h-0 flex-1 overflow-auto scrollbar-thin">
        {writing && <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 bg-[linear-gradient(90deg,transparent_0%,var(--primary)_50%,transparent_100%)] bg-[length:200%_100%] motion-safe:animate-shimmer" aria-hidden />}
        {shown === "preview" &&
          (children !== undefined ? (
            <div className="p-4">{children}</div>
          ) : kind === "html" ? (
            <iframe title={`${title} preview`} srcDoc={content} sandbox="allow-scripts" className="block size-full min-h-80 bg-white" />
          ) : (
            <div className="mx-auto max-w-prose p-5 text-sm leading-relaxed">
              <MarkdownLite>{content}</MarkdownLite>
            </div>
          ))}
        {shown === "code" && (
          <div className="p-3">
            <CodeBlock files={[{ name, code: content || " " }]} />
          </div>
        )}
        {shown === "changes" && prev && (
          <div className="p-3">
            <CodeDiff before={prev.content} after={content} filename={`v${index} → v${index + 1}`} />
          </div>
        )}
      </div>
    </section>
    </>
  );
}
