"use client";

import { useRef, useState } from "react";
import { Check, ChevronsUpDown, Plus, Search } from "lucide-react";
import { useClickOutside, useControllable, useEscape } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface Workspace {
  id: string;
  name: string;
  /** e.g. "Pro plan · 12 members" */
  meta?: string;
  /** Logo colour when there's no image. */
  color?: string;
  logo?: string;
}

export interface WorkspaceSwitcherProps {
  workspaces: Workspace[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Shows "Create workspace" at the bottom. */
  onCreate?: () => void;
  /** Collapses to just the logo, for narrow sidebars. */
  compact?: boolean;
  /** Extra classes for the trigger. */
  className?: string;
}

function Logo({ w, size = 28 }: { w: Workspace; size?: number }) {
  return w.logo ? (
    <img src={w.logo} alt="" className="shrink-0 rounded-md object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-md text-xs font-bold text-white" style={{ width: size, height: size, background: w.color ?? "var(--primary)" }}>
      {w.name[0]?.toUpperCase()}
    </span>
  );
}

/**
 * The team or workspace picker at the top of a SaaS sidebar, like Linear's or Vercel's: the
 * current workspace, a searchable list with ⌘1–⌘9 shortcuts, and "Create workspace".
 */
export function WorkspaceSwitcher({ workspaces, value, defaultValue, onValueChange, onCreate, compact, className }: WorkspaceSwitcherProps) {
  const [v, setV] = useControllable({ value, defaultValue: defaultValue ?? workspaces[0]?.id, onChange: onValueChange });
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useClickOutside(root, () => setOpen(false), open);
  useEscape(() => (setOpen(false), trigger.current?.focus()), open);
  const cur = workspaces.find((w) => w.id === v) ?? workspaces[0];
  const list = workspaces.filter((w) => w.name.toLowerCase().includes(q.trim().toLowerCase()));
  const pick = (w: Workspace) => (setV(w.id), setOpen(false), setQ(""), trigger.current?.focus());

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Workspace: ${cur?.name}`}
        onClick={() => (setOpen((o) => !o), setActive(Math.max(0, workspaces.indexOf(cur))))}
        className={cn("flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-accent", compact && "w-auto", className)}
      >
        {cur && <Logo w={cur} />}
        {!compact && cur && (
          <>
            <span className="grid min-w-0 flex-1 leading-tight">
              <span className="truncate text-sm font-semibold">{cur.name}</span>
              {cur.meta && <span className="truncate text-xs text-muted-foreground">{cur.meta}</span>}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </>
        )}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-64 animate-in overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl">
          <label className="flex items-center gap-2 border-b px-3">
            <Search className="size-3.5 text-muted-foreground" />
            <input
              autoFocus
              value={q}
              onChange={(e) => (setQ(e.target.value), setActive(0))}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => Math.min(list.length - 1, a + 1)));
                if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => Math.max(0, a - 1)));
                if (e.key === "Enter" && list[active]) pick(list[active]);
                if ((e.metaKey || e.ctrlKey) && /^[1-9]$/.test(e.key) && workspaces[+e.key - 1]) (e.preventDefault(), pick(workspaces[+e.key - 1]));
              }}
              placeholder="Find workspace"
              aria-label="Find workspace"
              aria-controls="ws-list"
              aria-activedescendant={list[active] ? `ws-${list[active].id}` : undefined}
              className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <ul id="ws-list" role="listbox" aria-label="Workspaces" className="max-h-64 overflow-y-auto p-1">
            {list.map((w, n) => (
              <li key={w.id} id={`ws-${w.id}`} role="option" aria-selected={w.id === v} onClick={() => pick(w)} onPointerEnter={() => setActive(n)} className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5", n === active && "bg-accent")}>
                <Logo w={w} size={24} />
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate text-sm">{w.name}</span>
                  {w.meta && <span className="truncate text-[11px] text-muted-foreground">{w.meta}</span>}
                </span>
                {w.id === v ? <Check className="size-4 text-primary" /> : workspaces.indexOf(w) < 9 && <kbd className="font-mono text-[10px] text-muted-foreground">⌘{workspaces.indexOf(w) + 1}</kbd>}
              </li>
            ))}
            {list.length === 0 && <li className="px-3 py-4 text-center text-xs text-muted-foreground">No workspaces match</li>}
          </ul>
          {onCreate && (
            <button type="button" onClick={() => (setOpen(false), onCreate())} className="flex w-full items-center gap-2.5 border-t px-3 py-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">
              <span className="grid size-6 place-items-center rounded-md border border-dashed">
                <Plus className="size-3.5" />
              </span>
              Create workspace
            </button>
          )}
        </div>
      )}
    </div>
  );
}
