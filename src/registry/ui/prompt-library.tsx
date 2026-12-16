"use client";

import { Fragment, useMemo, useState } from "react";
import { Check, Copy, Search, Send } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

export interface PromptTemplate {
  id: string;
  title: string;
  /** Template text with {{variables}}. */
  template: string;
  /** Group shown as a heading in the list. */
  group?: string;
}

export interface PromptLibraryProps {
  templates: PromptTemplate[];
  /** Called with the filled-in prompt. */
  onUse?: (prompt: string, template: PromptTemplate) => void;
  /** Extra classes for the root element. */
  className?: string;
}

const VAR = /\{\{\s*([\w-]+)\s*\}\}/g;
const varsOf = (t: string) => Array.from(new Set(Array.from(t.matchAll(VAR), (m) => m[1])));
const pretty = (v: string) => v.replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/**
 * Saved prompts with {{variables}}: pick one, fill in the blanks, and see the finished prompt
 * update live before you copy or send it.
 */
export function PromptLibrary({ templates, onUse, className }: PromptLibraryProps) {
  const [sel, setSel] = useState(templates[0]?.id);
  const [values, setValues] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const t = templates.find((x) => x.id === sel) ?? templates[0];
  const vars = useMemo(() => (t ? varsOf(t.template) : []), [t]);
  const filled = t ? t.template.replace(VAR, (_, v) => values[v]?.trim() || `{{${v}}}`) : "";
  const missing = vars.filter((v) => !values[v]?.trim());
  const shown = templates.filter((x) => `${x.title} ${x.template}`.toLowerCase().includes(query.trim().toLowerCase()));
  const groups = Array.from(new Set(shown.map((x) => x.group ?? "")));

  return (
    <div className={cn("grid w-full overflow-hidden rounded-2xl border bg-card md:grid-cols-[14rem_1fr]", className)}>
      <div className="grid content-start gap-2 border-b p-3 md:border-b-0 md:border-r">
        <label className="flex h-8 items-center gap-2 rounded-lg border bg-background px-2 focus-within:ring-3 focus-within:ring-ring/20">
          <Search className="size-3.5 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search prompts" aria-label="Search prompts" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
        </label>
        <div role="listbox" aria-label="Prompts" className="flex gap-1 overflow-x-auto md:grid md:max-h-80 md:overflow-y-auto">
          {groups.map((g) => (
            <Fragment key={g}>
              {g && <p className="hidden px-2 pt-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground md:block">{g}</p>}
              {shown
                .filter((x) => (x.group ?? "") === g)
                .map((x) => (
                  <button key={x.id} type="button" role="option" aria-selected={x.id === t?.id} onClick={() => (setSel(x.id), setValues({}))} className={cn("shrink-0 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors", x.id === t?.id ? "bg-accent font-medium" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}>
                    {x.title}
                  </button>
                ))}
            </Fragment>
          ))}
        </div>
      </div>
      {t && (
        <div className="grid min-w-0 content-start gap-4 p-4">
          <p className="font-semibold">{t.title}</p>
          {vars.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {vars.map((v) => (
                <label key={v} className="grid min-w-0 gap-1 text-sm">
                  <span className="text-xs font-medium text-muted-foreground">{pretty(v)}</span>
                  <input value={values[v] ?? ""} onChange={(e) => setValues((s) => ({ ...s, [v]: e.target.value }))} className="h-9 w-full min-w-0 rounded-lg border bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/25" />
                </label>
              ))}
            </div>
          )}
          <div className="whitespace-pre-wrap rounded-xl border bg-muted/40 p-3.5 text-sm leading-relaxed" aria-live="polite">
            {filled.split(/(\{\{[\w-]+\}\})/).map((chunk, i) =>
              /^\{\{[\w-]+\}\}$/.test(chunk) ? (
                <mark key={i} className="rounded bg-primary/15 px-1 font-mono text-[12px] text-primary">
                  {pretty(chunk.slice(2, -2))}
                </mark>
              ) : (
                <span key={i}>{chunk}</span>
              )
            )}
          </div>
          <div className="flex items-center justify-end gap-2">
            {missing.length > 0 && <span className="mr-auto text-xs text-muted-foreground">{missing.length} left to fill</span>}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                copyText(filled);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
            </Button>
            <Button size="sm" disabled={missing.length > 0} onClick={() => onUse?.(filled, t)}>
              <Send /> Use prompt
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
