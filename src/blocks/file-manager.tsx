"use client";

import type * as React from "react";
import { useMemo, useRef, useState } from "react";
import { Clock, FileArchive, FileCode2, FileImage, FileText, FolderClosed, HardDrive, LayoutGrid, List, Search, Share2, Star, Trash2, Upload, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Breadcrumb } from "@/registry/ui/breadcrumb";
import { Button } from "@/registry/ui/button";
import { Checkbox } from "@/registry/ui/checkbox";
import { Folder } from "@/registry/ui/folder";
import { toast } from "@/registry/ui/toast";
import { ToggleGroup } from "@/registry/ui/toggle-group";
import { UsageMeter } from "@/registry/ui/usage-meter";

interface Item {
  id: string;
  name: string;
  kind: "folder" | "image" | "doc" | "code" | "archive";
  size: number;
  modified: string;
  parent: string | null;
  starred?: boolean;
  hue?: number;
}

const START: Item[] = [
  { id: "f1", name: "Design", kind: "folder", size: 0, modified: "Today", parent: null, hue: 255 },
  { id: "f2", name: "Marketing", kind: "folder", size: 0, modified: "Yesterday", parent: null, hue: 330 },
  { id: "f3", name: "Releases", kind: "folder", size: 0, modified: "Mon", parent: null, hue: 75 },
  { id: "a1", name: "hero.png", kind: "image", size: 1_840_000, modified: "Today", parent: null, starred: true, hue: 250 },
  { id: "a2", name: "roadmap.pdf", kind: "doc", size: 412_000, modified: "Yesterday", parent: null },
  { id: "a3", name: "theme.css", kind: "code", size: 6_200, modified: "Mon", parent: null },
  { id: "a4", name: "brand-kit.zip", kind: "archive", size: 24_500_000, modified: "Sep 12", parent: null },
  { id: "a5", name: "dashboard.png", kind: "image", size: 960_000, modified: "Sep 10", parent: null, hue: 160 },
  { id: "d1", name: "settings-v2.png", kind: "image", size: 1_220_000, modified: "Today", parent: "f1", hue: 30 },
  { id: "d2", name: "components.fig", kind: "doc", size: 8_400_000, modified: "Today", parent: "f1" },
  { id: "d3", name: "icons", kind: "folder", size: 0, modified: "Sep 2", parent: "f1", hue: 160 },
  { id: "m1", name: "launch-post.md", kind: "doc", size: 9_800, modified: "Yesterday", parent: "f2" },
  { id: "m2", name: "og-image.png", kind: "image", size: 380_000, modified: "Yesterday", parent: "f2", hue: 300 },
  { id: "r1", name: "changelog.md", kind: "doc", size: 14_000, modified: "Mon", parent: "f3" },
];

const ICONS: Record<Item["kind"], React.ElementType> = { folder: FolderClosed, image: FileImage, doc: FileText, code: FileCode2, archive: FileArchive };
const fmt = (b: number) => (b === 0 ? "—" : b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(1)} MB`);
const NAV = [
  { id: "all", label: "My files", icon: HardDrive },
  { id: "recent", label: "Recent", icon: Clock },
  { id: "starred", label: "Starred", icon: Star },
  { id: "shared", label: "Shared", icon: Users },
];

function Thumb({ item, className }: { item: Item; className?: string }) {
  const Icon = ICONS[item.kind];
  if (item.kind === "image")
    return <span className={cn("block", className)} style={{ background: `linear-gradient(140deg, oklch(0.78 0.11 ${item.hue}), oklch(0.45 0.12 ${(item.hue ?? 0) + 60}))` }} aria-hidden />;
  return (
    <span className={cn("grid place-items-center bg-muted text-muted-foreground", className)} aria-hidden>
      <Icon className="size-7" />
    </span>
  );
}

/** A file manager: sidebar with storage, breadcrumbs, grid and list views, search, multi-select with bulk actions, upload and a details panel. */
export default function FileManagerBlock() {
  const [items, setItems] = useState(START);
  const [cwd, setCwd] = useState<string | null>(null);
  const [nav, setNav] = useState("all");
  const [view, setView] = useState("grid");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [detail, setDetail] = useState<string | null>(null);
  const upload = useRef<HTMLInputElement>(null);

  const path = useMemo(() => {
    const out: Item[] = [];
    for (let id = cwd; id; id = items.find((i) => i.id === id)?.parent ?? null) {
      const f = items.find((i) => i.id === id);
      if (f) out.unshift(f);
    }
    return out;
  }, [cwd, items]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = q ? items.filter((i) => i.name.toLowerCase().includes(q)) : nav === "starred" ? items.filter((i) => i.starred) : nav === "recent" ? items.filter((i) => i.modified === "Today" || i.modified === "Yesterday") : nav === "shared" ? [] : items.filter((i) => i.parent === cwd);
    list = [...list].sort((a, b) => Number(b.kind === "folder") - Number(a.kind === "folder") || a.name.localeCompare(b.name));
    return list;
  }, [items, cwd, nav, query]);
  const used = items.reduce((a, i) => a + i.size, 0);
  const info = items.find((i) => i.id === detail) ?? null;

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  const openItem = (i: Item) => {
    if (i.kind === "folder") {
      setCwd(i.id);
      setNav("all");
      setQuery("");
      setSelected(new Set());
      setDetail(null);
    } else setDetail(i.id);
  };
  const remove = (ids: string[]) => {
    const gone = items.filter((i) => ids.includes(i.id) || ids.includes(i.parent ?? ""));
    setItems((all) => all.filter((i) => !gone.includes(i)));
    setSelected(new Set());
    if (detail && ids.includes(detail)) setDetail(null);
    toast(`Deleted ${ids.length} item${ids.length === 1 ? "" : "s"}`, { action: { label: "Undo", onClick: () => setItems((all) => [...all, ...gone]) } });
  };
  const add = (files: FileList) => {
    const added: Item[] = [...files].map((f, n) => ({
      id: `u${Date.now()}${n}`,
      name: f.name,
      kind: f.type.startsWith("image/") ? "image" : /zip|tar|gz/.test(f.type) ? "archive" : /json|javascript|css|html|typescript/.test(f.type) ? "code" : "doc",
      size: f.size,
      modified: "Today",
      parent: cwd,
      hue: (n * 70 + 200) % 360,
    }));
    setItems((all) => [...all, ...added]);
    toast.success(`Uploaded ${added.length} file${added.length === 1 ? "" : "s"}`, { description: "Kept in this page only." });
  };

  return (
    <div className="relative flex h-[640px] w-full overflow-hidden rounded-2xl border bg-background text-foreground">
      <aside className="hidden w-56 shrink-0 flex-col border-r bg-muted/30 p-3 md:flex" aria-label="Places">
        <Button className="mb-3" onClick={() => upload.current?.click()}>
          <Upload /> Upload
        </Button>
        <nav className="grid gap-0.5">
          {NAV.map((n) => (
            <button key={n.id} type="button" aria-current={nav === n.id ? "page" : undefined} onClick={() => (setNav(n.id), setCwd(null), setQuery(""), setSelected(new Set()))} className={cn("flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors", nav === n.id ? "bg-accent font-medium" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}>
              <n.icon className="size-4" /> {n.label}
            </button>
          ))}
        </nav>
        <UsageMeter className="mt-auto" size="compact" label="Storage" value={used} limit={50 * 1048576} format={(n) => fmt(n)} />
      </aside>

      <section className="flex min-w-0 flex-1 flex-col" aria-label="Files">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <Breadcrumb
            className="min-w-0 flex-1"
            items={[{ label: NAV.find((n) => n.id === nav)?.label ?? "My files", href: "#" }, ...path.map((p) => ({ label: p.name, href: "#" }))]}
            renderLink={(item, children) => (
              <button type="button" onClick={() => setCwd(path.find((p) => p.name === item.label)?.id ?? null)} className="hover:text-foreground">
                {children}
              </button>
            )}
          />
          <label className="order-last flex h-8 w-full items-center gap-1.5 rounded-lg border bg-background px-2 focus-within:ring-3 focus-within:ring-ring/20 sm:order-none sm:w-52">
            <Search className="size-3.5 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search files" aria-label="Search files" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
          </label>
          <ToggleGroup
            size="sm"
            value={view}
            onValueChange={setView}
            options={[
              { value: "grid", icon: LayoutGrid, "aria-label": "Grid view" },
              { value: "list", icon: List, "aria-label": "List view" },
            ]}
          />
          <Button size="icon-sm" variant="outline" className="md:hidden" aria-label="Upload" onClick={() => upload.current?.click()}>
            <Upload />
          </Button>
          <input ref={upload} type="file" multiple className="sr-only" onChange={(e) => (e.target.files?.length && add(e.target.files), (e.target.value = ""))} />
        </div>

        {selected.size > 0 && (
          <div className="flex animate-in items-center gap-2 border-b bg-primary/5 px-4 py-2 text-sm" role="toolbar" aria-label="Selection">
            <span className="font-medium">{selected.size} selected</span>
            <Button size="sm" variant="ghost" onClick={() => toast("Share link copied", { description: "Example only" })}>
              <Share2 /> Share
            </Button>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => remove([...selected])}>
              <Trash2 /> Delete
            </Button>
            <Button size="icon-sm" variant="ghost" className="ml-auto" aria-label="Clear selection" onClick={() => setSelected(new Set())}>
              <X />
            </Button>
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          <div className="min-w-0 flex-1 overflow-y-auto p-4">
            {shown.length === 0 ? (
              <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">{nav === "shared" ? "Nothing has been shared with you yet" : query ? "No files match" : "This folder is empty"}</div>
            ) : view === "grid" ? (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
                {shown.map((i) =>
                  i.kind === "folder" ? (
                    <li key={i.id} className="grid place-items-center">
                      <Folder label={i.name} meta={((n) => `${n} item${n === 1 ? "" : "s"}`)(items.filter((c) => c.parent === i.id).length)} size={100} color={`oklch(0.7 0.13 ${i.hue})`} onClick={() => openItem(i)} items={items.filter((c) => c.parent === i.id && c.kind === "image").slice(0, 3).map((c) => <Thumb key={c.id} item={c} className="size-full" />)} />
                    </li>
                  ) : (
                    <li key={i.id} className={cn("group relative overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md", (selected.has(i.id) || detail === i.id) && "ring-2 ring-primary")}>
                      <button type="button" onClick={() => openItem(i)} className="grid w-full text-left" aria-label={`${i.name}, ${fmt(i.size)}`}>
                        <Thumb item={i} className="aspect-[4/3] w-full" />
                        <span className="grid gap-0.5 p-2.5">
                          <span className="truncate text-[13px] font-medium">{i.name}</span>
                          <span className="text-[11px] text-muted-foreground">
                            {fmt(i.size)} · {i.modified}
                          </span>
                        </span>
                      </button>
                      <span className={cn("absolute left-2 top-2 rounded-md bg-background/90 p-0.5 transition-opacity", selected.has(i.id) ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100")}>
                        <Checkbox checked={selected.has(i.id)} onCheckedChange={() => toggle(i.id)} aria-label={`Select ${i.name}`} />
                      </span>
                      {i.starred && <Star className="absolute right-2 top-2 size-4 fill-amber-400 text-amber-400" aria-label="Starred" />}
                    </li>
                  )
                )}
              </ul>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b">
                    <th className="w-8 pb-2 font-normal">
                      <Checkbox
                        aria-label="Select all"
                        checked={selected.size === 0 ? false : selected.size === shown.length ? true : "indeterminate"}
                        onCheckedChange={(c) => setSelected(c === true ? new Set(shown.map((i) => i.id)) : new Set())}
                      />
                    </th>
                    <th className="pb-2 font-normal">Name</th>
                    <th className="hidden pb-2 font-normal sm:table-cell">Size</th>
                    <th className="hidden pb-2 font-normal sm:table-cell">Modified</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((i) => {
                    const Icon = ICONS[i.kind];
                    return (
                      <tr key={i.id} className={cn("border-b last:border-0 hover:bg-accent/50", selected.has(i.id) && "bg-primary/5")}>
                        <td className="py-2">
                          <Checkbox checked={selected.has(i.id)} onCheckedChange={() => toggle(i.id)} aria-label={`Select ${i.name}`} />
                        </td>
                        <td className="py-2">
                          <button type="button" onClick={() => openItem(i)} className="flex items-center gap-2.5 font-medium hover:underline">
                            <Icon className={cn("size-4", i.kind === "folder" ? "text-amber-500" : "text-muted-foreground")} />
                            {i.name}
                            {i.starred && <Star className="size-3 fill-amber-400 text-amber-400" aria-label="Starred" />}
                          </button>
                        </td>
                        <td className="hidden py-2 tabular-nums text-muted-foreground sm:table-cell">{fmt(i.size)}</td>
                        <td className="hidden py-2 text-muted-foreground sm:table-cell">{i.modified}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {info && (
            <aside className="absolute inset-y-0 right-0 z-10 flex w-72 animate-in flex-col gap-4 overflow-y-auto border-l bg-background p-4 shadow-xl lg:static lg:shadow-none" aria-label="Details">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Details</h3>
                <Button size="icon-sm" variant="ghost" aria-label="Close details" onClick={() => setDetail(null)}>
                  <X />
                </Button>
              </div>
              <Thumb item={info} className="aspect-[4/3] w-full overflow-hidden rounded-xl" />
              <p className="break-all font-medium">{info.name}</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Size</dt>
                <dd>{fmt(info.size)}</dd>
                <dt className="text-muted-foreground">Type</dt>
                <dd className="capitalize">{info.kind}</dd>
                <dt className="text-muted-foreground">Modified</dt>
                <dd>{info.modified}</dd>
                <dt className="text-muted-foreground">Owner</dt>
                <dd>synccn</dd>
              </dl>
              <div className="mt-auto grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => setItems((all) => all.map((i) => (i.id === info.id ? { ...i, starred: !i.starred } : i)))}>
                  <Star className={cn(info.starred && "fill-amber-400 text-amber-400")} /> {info.starred ? "Unstar" : "Star"}
                </Button>
                <Button variant="outline" size="sm" className="text-destructive" onClick={() => remove([info.id])}>
                  <Trash2 /> Delete
                </Button>
              </div>
            </aside>
          )}
        </div>
      </section>
    </div>
  );
}
