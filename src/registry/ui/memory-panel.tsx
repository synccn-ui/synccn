"use client";

import { useMemo, useState } from "react";
import { Brain, Pause, Pencil, Play, Search, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/registry/ui/toast";

export interface Memory {
  id: string;
  text: string;
  category: string;
  /** When it was learned, already formatted. */
  added?: string;
}

export interface MemoryPanelProps {
  memories: Memory[];
  /** Called with the full new list after an edit, forget or undo. */
  onMemoriesChange: (memories: Memory[]) => void;
  /** Whether the assistant is currently saving new memories. */
  paused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * What the assistant remembers about you, in plain sentences you can search, filter by
 * category, edit and forget (with undo). A pause switch stops it saving new memories.
 */
export function MemoryPanel({ memories, onMemoriesChange, paused = false, onPausedChange, className }: MemoryPanelProps) {
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const cats = useMemo(() => ["All", ...Array.from(new Set(memories.map((m) => m.category)))], [memories]);
  const shown = memories.filter((m) => (cat === "All" || m.category === cat) && m.text.toLowerCase().includes(query.trim().toLowerCase()));

  const forget = (m: Memory) => {
    const before = memories;
    onMemoriesChange(memories.filter((x) => x.id !== m.id));
    toast("Forgotten", { description: m.text, action: { label: "Undo", onClick: () => onMemoriesChange(before) } });
  };
  const save = (m: Memory) => {
    if (draft.trim()) onMemoriesChange(memories.map((x) => (x.id === m.id ? { ...x, text: draft.trim() } : x)));
    setEditing(null);
  };

  return (
    <section aria-label="Memory" className={cn("grid w-full gap-3 rounded-2xl border bg-card p-4", className)}>
      <header className="flex items-center gap-2">
        <Brain className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold">Memory</h3>
        <span className="text-xs text-muted-foreground">{memories.length} saved</span>
        <button type="button" aria-pressed={paused} onClick={() => onPausedChange?.(!paused)} className={cn("ml-auto inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors", paused ? "border-warning/50 bg-warning/10 text-amber-700 dark:text-warning" : "hover:bg-accent")}>
          {paused ? <Play className="size-3" /> : <Pause className="size-3" />}
          {paused ? "Paused" : "Pause"}
        </button>
      </header>
      {paused && <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-amber-800 dark:text-warning">New memories aren't being saved. Existing ones are still used.</p>}
      <label className="flex h-9 items-center gap-2 rounded-lg border bg-background px-2.5 focus-within:ring-3 focus-within:ring-ring/20">
        <Search className="size-3.5 text-muted-foreground" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search memories" aria-label="Search memories" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </label>
      <div role="tablist" aria-label="Category" className="flex flex-wrap gap-1">
        {cats.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={cn("h-7 rounded-full px-2.5 text-xs transition-colors", cat === c ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground")}>
            {c}
          </button>
        ))}
      </div>
      <ul className="grid gap-1">
        {shown.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">{query ? "No memories match" : "Nothing remembered yet"}</li>}
        {shown.map((m) => (
          <li key={m.id} className="group flex items-start gap-2 rounded-lg px-2.5 py-2 hover:bg-muted/50">
            {editing === m.id ? (
              <form
                className="flex flex-1 gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  save(m);
                }}
              >
                <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => save(m)} onKeyDown={(e) => e.key === "Escape" && setEditing(null)} aria-label="Edit memory" className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/25" />
              </form>
            ) : (
              <div className="grid min-w-0 flex-1 gap-0.5">
                <p className="text-sm leading-snug">{m.text}</p>
                <p className="text-[11px] text-muted-foreground">
                  {m.category}
                  {m.added && ` · ${m.added}`}
                </p>
              </div>
            )}
            {editing !== m.id && (
              <span className="flex shrink-0 gap-0.5 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                <button type="button" aria-label={`Edit: ${m.text}`} onClick={() => (setEditing(m.id), setDraft(m.text))} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
                  <Pencil className="size-3.5" />
                </button>
                <button type="button" aria-label={`Forget: ${m.text}`} onClick={() => forget(m)} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-destructive">
                  <Trash2 className="size-3.5" />
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
