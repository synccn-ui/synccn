"use client";

import type * as React from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  CornerLeftUp,
  Copy,
  Download,
  ExternalLink,
  File,
  FileArchive,
  FileAudio,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  LayoutGrid,
  List,
  Pencil,
  Search,
  SearchX,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useControllable } from "@/lib/hooks";
import { Breadcrumb } from "@/registry/ui/breadcrumb";
import { Button } from "@/registry/ui/button";
import { ContextMenu, type ContextMenuItem } from "@/registry/ui/context-menu";
import { EmptyState } from "@/registry/ui/empty-state";
import { Input } from "@/registry/ui/input";
import { ToggleGroup } from "@/registry/ui/toggle-group";

export interface FileNode {
  /** Unique id. */
  id: string;
  /** File or folder name, including the extension. */
  name: string;
  /** Folders can hold children and be opened. */
  type: "file" | "folder";
  /** Size in bytes (files only; folders add up their contents). */
  size?: number;
  /** Last modified, as a Date, timestamp or ISO string. */
  modified?: Date | string | number;
  /** Kind label shown in details, e.g. "PNG image". Guessed from the extension if omitted. */
  kind?: string;
  /** File URL; images use it for thumbnails and previews, Download falls back to it. */
  url?: string;
  /** Folder contents. */
  children?: FileNode[];
}

export type FileExplorerView = "list" | "grid";
type SortKey = "name" | "size" | "modified";

export interface FileExplorerProps {
  /** Controlled tree of files and folders. */
  nodes?: FileNode[];
  /** Starting tree when uncontrolled. */
  defaultNodes?: FileNode[];
  /** Called with the whole new tree after a move, rename, delete, duplicate or new folder. */
  onNodesChange?: (nodes: FileNode[]) => void;
  /** Controlled selection (node ids). */
  selected?: string[];
  /** Called with the selected ids. */
  onSelectionChange?: (ids: string[]) => void;
  /** Controlled open folder id; null is the root. */
  folder?: string | null;
  /** Folder open at first when uncontrolled. */
  defaultFolder?: string | null;
  /** Called when the open folder changes. */
  onFolderChange?: (id: string | null) => void;
  /** Called when a file is opened by double-click, Enter or the menu. Folders open in place. */
  onOpen?: (node: FileNode) => void;
  /** Called after nodes are dragged into a folder (null is the root). */
  onMove?: (ids: string[], targetId: string | null) => void;
  /** Called after a node is renamed. */
  onRename?: (id: string, name: string) => void;
  /** Called after nodes are deleted. */
  onDelete?: (ids: string[]) => void;
  /** Called with the new folder and its parent (null is the root). */
  onCreateFolder?: (folder: FileNode, parentId: string | null) => void;
  /** Called by the Download menu item. Without it, files with a url download directly. */
  onDownload?: (nodes: FileNode[]) => void;
  /**
   * Starting layout of the right pane.
   * @default "list"
   */
  defaultView?: FileExplorerView;
  /**
   * Name of the top-level folder.
   * @default "My files"
   */
  rootLabel?: string;
  /** Hides rename, delete, move and new folder. */
  readOnly?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

const ROOT = "__root__";
const IMG = /\.(png|jpe?g|gif|webp|avif|svg|bmp|ico)$/i;
const fmtDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

const ext = (name: string) => (name.includes(".") ? name.split(".").pop()!.toLowerCase() : "");
const isImage = (n: FileNode) => n.type === "file" && (IMG.test(n.name) || /image/i.test(n.kind ?? ""));
const time = (m: FileNode["modified"]) => (m === undefined ? 0 : m instanceof Date ? m.getTime() : typeof m === "number" ? m : Date.parse(m) || 0);
const fmtModified = (m: FileNode["modified"]) => {
  const t = time(m);
  return t ? fmtDate.format(t) : typeof m === "string" ? m : "—";
};
const fmtSize = (b: number) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : b < 1073741824 ? `${(b / 1048576).toFixed(1)} MB` : `${(b / 1073741824).toFixed(2)} GB`;

const CATEGORY: [RegExp, string, React.ElementType][] = [
  [IMG, "image", FileImage],
  [/\.(mp4|mov|webm|mkv|avi)$/i, "video", FileVideo],
  [/\.(mp3|wav|flac|ogg|m4a)$/i, "audio", FileAudio],
  [/\.(zip|tar|gz|rar|7z)$/i, "archive", FileArchive],
  [/\.(csv|xlsx?|numbers)$/i, "spreadsheet", FileSpreadsheet],
  [/\.(jsx?|tsx?|css|html|json|py|go|rs|sh|ya?ml)$/i, "code", FileCode2],
  [/\.(pdf|md|txt|docx?|rtf|pages|fig|sketch)$/i, "document", FileText],
];

function iconFor(n: FileNode): React.ElementType {
  if (n.type === "folder") return Folder;
  return CATEGORY.find(([re]) => re.test(n.name))?.[2] ?? File;
}

/** Human kind label, e.g. "PNG image" or "Folder". */
function kindOf(n: FileNode): string {
  if (n.kind) return n.kind;
  if (n.type === "folder") return "Folder";
  const e = ext(n.name);
  const cat = CATEGORY.find(([re]) => re.test(n.name))?.[1];
  return e ? `${e.toUpperCase()} ${cat ?? "file"}` : "File";
}

interface Entry {
  node: FileNode;
  parent: string | null;
}

function buildIndex(nodes: FileNode[]) {
  const map = new Map<string, Entry>();
  const walk = (list: FileNode[], parent: string | null) =>
    list.forEach((n) => {
      map.set(n.id, { node: n, parent });
      if (n.children) walk(n.children, n.id);
    });
  walk(nodes, null);
  return map;
}

const totalSize = (n: FileNode): number => (n.type === "folder" ? (n.children ?? []).reduce((a, c) => a + totalSize(c), 0) : n.size ?? 0);

function mapTree(list: FileNode[], fn: (n: FileNode) => FileNode | null): FileNode[] {
  const out: FileNode[] = [];
  for (const n of list) {
    const m = fn(n);
    if (!m) continue;
    out.push(m.children ? { ...m, children: mapTree(m.children, fn) } : m);
  }
  return out;
}

function insertInto(list: FileNode[], parent: string | null, add: FileNode[], after?: string): FileNode[] {
  const place = (arr: FileNode[]) => {
    if (!after) return [...arr, ...add];
    const i = arr.findIndex((n) => n.id === after);
    return i < 0 ? [...arr, ...add] : [...arr.slice(0, i + 1), ...add, ...arr.slice(i + 1)];
  };
  if (parent === null) return place(list);
  return mapTree(list, (n) => (n.id === parent ? { ...n, children: place(n.children ?? []) } : n));
}

let seq = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

function cloneDeep(n: FileNode, name?: string): FileNode {
  return { ...n, id: newId("copy"), name: name ?? n.name, children: n.children?.map((c) => cloneDeep(c)) };
}

function uniqueName(siblings: FileNode[], wanted: string, copy = false): string {
  const taken = new Set(siblings.map((s) => s.name.toLowerCase()));
  const dot = wanted.lastIndexOf(".");
  const stem = dot > 0 ? wanted.slice(0, dot) : wanted;
  const tail = dot > 0 ? wanted.slice(dot) : "";
  let candidate = copy ? `${stem} copy${tail}` : wanted;
  for (let i = 2; taken.has(candidate.toLowerCase()); i++) candidate = copy ? `${stem} copy ${i}${tail}` : `${stem} (${i})${tail}`;
  return candidate;
}

function Thumb({ node, className, iconClass }: { node: FileNode; className?: string; iconClass?: string }) {
  const Icon = iconFor(node);
  if (isImage(node) && node.url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={node.url} alt="" loading="lazy" draggable={false} className={cn("object-cover", className)} />;
  return (
    <span aria-hidden className={cn("grid place-items-center", node.type === "folder" ? "text-primary" : "text-muted-foreground", className)}>
      <Icon className={iconClass} />
    </span>
  );
}

/**
 * A two-pane file browser: folder tree on the left, the open folder as a sortable list or grid on the right.
 * Supports multi-select, inline rename, drag to move, a context menu, recursive search and a details panel.
 */
export function FileExplorer({
  nodes,
  defaultNodes = [],
  onNodesChange,
  selected,
  onSelectionChange,
  folder,
  defaultFolder = null,
  onFolderChange,
  onOpen,
  onMove,
  onRename,
  onDelete,
  onCreateFolder,
  onDownload,
  defaultView = "list",
  rootLabel = "My files",
  readOnly = false,
  className,
}: FileExplorerProps) {
  const uid = useId();
  const [tree, setTree] = useControllable({ value: nodes, defaultValue: defaultNodes, onChange: onNodesChange });
  const [sel, setSel] = useControllable<string[]>({ value: selected, defaultValue: [], onChange: onSelectionChange });
  const [cwd, setCwdRaw] = useControllable<string | null>({ value: folder, defaultValue: defaultFolder, onChange: onFolderChange });
  const [view, setView] = useState<FileExplorerView>(defaultView);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "name", dir: 1 });
  const [active, setActive] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; value: string } | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set([ROOT]));
  const [treeFocus, setTreeFocus] = useState<string>(ROOT);
  const [drag, setDrag] = useState<{ ids: string[]; x: number; y: number } | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  const listRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const menuHost = useRef<HTMLDivElement>(null);
  const anchor = useRef<string | null>(null);
  const typed = useRef({ str: "", t: 0 });
  const suppressClick = useRef(false);

  const index = useMemo(() => buildIndex(tree), [tree]);
  const selSet = useMemo(() => new Set(sel), [sel]);
  const folderId = cwd && index.get(cwd)?.node.type === "folder" ? cwd : null;
  const childrenOf = (id: string | null) => (id ? (index.get(id)?.node.children ?? []) : tree);
  const optionId = (id: string) => `${uid}-o-${id}`;
  const treeId = (key: string) => `${uid}-t-${key}`;

  const path = useMemo(() => {
    const out: FileNode[] = [];
    for (let id = folderId; id; id = index.get(id)?.parent ?? null) {
      const e = index.get(id);
      if (e) out.unshift(e.node);
    }
    return out;
  }, [folderId, index]);

  const parentName = (id: string) => {
    const p = index.get(id)?.parent ?? null;
    return p ? (index.get(p)?.node.name ?? rootLabel) : rootLabel;
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list: FileNode[];
    if (q) {
      list = [];
      const walk = (arr: FileNode[]) =>
        arr.forEach((n) => {
          if (n.name.toLowerCase().includes(q)) list.push(n);
          if (n.children) walk(n.children);
        });
      walk(childrenOf(folderId));
    } else list = [...childrenOf(folderId)];
    const val = (n: FileNode) => (sort.key === "size" ? totalSize(n) : sort.key === "modified" ? time(n.modified) : 0);
    return list.sort(
      (a, b) =>
        Number(b.type === "folder") - Number(a.type === "folder") ||
        (sort.key === "name" ? a.name.localeCompare(b.name, undefined, { numeric: true }) : val(a) - val(b) || a.name.localeCompare(b.name)) * sort.dir
    );
  }, [tree, folderId, query, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const shownIds = useMemo(() => shown.map((n) => n.id), [shown]);

  // Drop selection that no longer exists (after deletes or external changes).
  useEffect(() => {
    if (sel.some((id) => !index.has(id))) setSel(sel.filter((id) => index.has(id)));
    if (active && !index.has(active)) setActive(null);
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the open folder's ancestors expanded in the tree.
  useEffect(() => {
    setExpanded((s) => {
      const n = new Set(s);
      n.add(ROOT);
      path.slice(0, -1).forEach((p) => n.add(p.id));
      return n;
    });
  }, [path]);

  useEffect(() => {
    if (active) document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (msg: string) => setAnnounce(msg);

  const setCwd = (id: string | null) => {
    setCwdRaw(id);
    setQuery("");
    setSel([]);
    setActive(null);
    setRenaming(null);
    anchor.current = null;
    setTreeFocus(id ?? ROOT);
    say(`Opened ${id ? (index.get(id)?.node.name ?? rootLabel) : rootLabel}`);
  };

  const goUp = () => {
    if (!folderId) return;
    const from = folderId;
    setCwd(index.get(folderId)?.parent ?? null);
    setActive(from);
    setSel([from]);
    anchor.current = from;
  };

  const open = (n: FileNode) => {
    if (n.type === "folder") setCwd(n.id);
    else onOpen?.(n);
  };

  // ---------- mutations ----------
  const commitTree = (next: FileNode[]) => setTree(next);

  const remove = (ids: string[]) => {
    if (readOnly || !ids.length) return;
    const set = new Set(ids);
    commitTree(mapTree(tree, (n) => (set.has(n.id) ? null : n)));
    setSel([]);
    onDelete?.(ids);
    say(`Deleted ${ids.length} item${ids.length === 1 ? "" : "s"}`);
    const i = shownIds.findIndex((id) => set.has(id));
    const nextActive = shownIds.slice(i).find((id) => !set.has(id)) ?? shownIds.slice(0, i).reverse().find((id) => !set.has(id));
    setActive(nextActive ?? null);
    if (folderId && set.has(folderId)) setCwd(null);
  };

  const isInside = (id: string | null, ancestor: string) => {
    for (let cur = id; cur; cur = index.get(cur)?.parent ?? null) if (cur === ancestor) return true;
    return false;
  };

  const topLevel = (ids: string[]) => ids.filter((id) => !ids.some((other) => other !== id && isInside(index.get(id)?.parent ?? null, other)));

  const canDrop = (key: string, ids: string[]) => {
    if (readOnly) return false;
    const target = key === ROOT ? null : key;
    if (target && index.get(target)?.node.type !== "folder") return false;
    if (ids.some((id) => id === target || (target !== null && isInside(target, id)))) return false;
    return ids.some((id) => (index.get(id)?.parent ?? null) !== target);
  };

  const moveTo = (ids: string[], key: string) => {
    if (!canDrop(key, ids)) return;
    const target = key === ROOT ? null : key;
    const moving = topLevel(ids).filter((id) => (index.get(id)?.parent ?? null) !== target);
    const set = new Set(moving);
    const siblings = [...childrenOf(target)];
    const moved = moving.map((id) => {
      const n = index.get(id)!.node;
      const renamed = { ...n, name: uniqueName(siblings, n.name) };
      siblings.push(renamed);
      return renamed;
    });
    commitTree(insertInto(mapTree(tree, (n) => (set.has(n.id) ? null : n)), target, moved));
    onMove?.(moving, target);
    setSel(sel.filter((id) => !set.has(id)));
    say(`Moved ${moving.length} item${moving.length === 1 ? "" : "s"} to ${target ? index.get(target)?.node.name : rootLabel}`);
  };

  const startRename = (id: string) => {
    const n = index.get(id)?.node;
    if (readOnly || !n) return;
    setActive(id);
    setRenaming({ id, value: n.name });
  };

  const renameError = (() => {
    if (!renaming) return null;
    const v = renaming.value.trim();
    if (!v) return "Name can't be empty";
    if (/[\\/]/.test(v)) return "Name can't contain slashes";
    const parent = index.get(renaming.id)?.parent ?? null;
    if (childrenOf(parent).some((s) => s.id !== renaming.id && s.name.toLowerCase() === v.toLowerCase())) return "That name is already taken";
    return null;
  })();

  const finishRename = (commit: boolean) => {
    if (!renaming) return;
    const n = index.get(renaming.id)?.node;
    const v = renaming.value.trim();
    if (commit && !renameError && n && v !== n.name) {
      commitTree(mapTree(tree, (x) => (x.id === renaming.id ? { ...x, name: v } : x)));
      onRename?.(renaming.id, v);
      say(`Renamed to ${v}`);
    }
    setRenaming(null);
    requestAnimationFrame(() => listRef.current?.focus());
  };

  const createFolder = () => {
    if (readOnly) return;
    setQuery("");
    const node: FileNode = { id: newId("folder"), name: uniqueName(childrenOf(folderId), "New folder"), type: "folder", modified: new Date(), children: [] };
    commitTree(insertInto(tree, folderId, [node]));
    onCreateFolder?.(node, folderId);
    setSel([node.id]);
    anchor.current = node.id;
    setActive(node.id);
    setRenaming({ id: node.id, value: node.name });
  };

  const duplicate = (ids: string[]) => {
    if (readOnly || !ids.length) return;
    let next = tree;
    const made: string[] = [];
    for (const id of topLevel(ids)) {
      const e = index.get(id);
      if (!e) continue;
      const copy = cloneDeep(e.node, uniqueName(childrenOf(e.parent), e.node.name, true));
      made.push(copy.id);
      next = insertInto(next, e.parent, [copy], id);
    }
    commitTree(next);
    setSel(made);
    setActive(made[made.length - 1] ?? null);
    say(`Duplicated ${made.length} item${made.length === 1 ? "" : "s"}`);
  };

  const download = (ids: string[]) => {
    const list = ids.map((id) => index.get(id)?.node).filter((n): n is FileNode => !!n && n.type === "file");
    if (onDownload) return onDownload(list);
    list.forEach((n) => {
      if (!n.url) return;
      const a = document.createElement("a");
      a.href = n.url;
      a.download = n.name;
      a.click();
    });
  };

  // ---------- selection ----------
  const selectClick = (e: React.MouseEvent, id: string) => {
    setActive(id);
    if (e.shiftKey && anchor.current && shownIds.includes(anchor.current)) {
      const a = shownIds.indexOf(anchor.current);
      const b = shownIds.indexOf(id);
      const range = shownIds.slice(Math.min(a, b), Math.max(a, b) + 1);
      setSel(e.ctrlKey || e.metaKey ? [...new Set([...sel, ...range])] : range);
      return;
    }
    anchor.current = id;
    if (e.ctrlKey || e.metaKey) setSel(selSet.has(id) ? sel.filter((x) => x !== id) : [...sel, id]);
    else setSel([id]);
  };

  const columns = () => {
    if (view === "list") return 1;
    const items = listRef.current?.querySelectorAll<HTMLElement>('[role="option"]');
    if (!items?.length) return 1;
    const top = items[0].offsetTop;
    let n = 0;
    while (n < items.length && items[n].offsetTop === top) n++;
    return Math.max(1, n);
  };

  const moveActive = (to: number, e: React.KeyboardEvent) => {
    if (!shownIds.length) return;
    const i = Math.max(0, Math.min(shownIds.length - 1, to));
    const id = shownIds[i];
    setActive(id);
    if (e.shiftKey) {
      const from = anchor.current && shownIds.includes(anchor.current) ? shownIds.indexOf(anchor.current) : i;
      setSel(shownIds.slice(Math.min(from, i), Math.max(from, i) + 1));
    } else if (!(e.ctrlKey || e.metaKey)) {
      setSel([id]);
      anchor.current = id;
    }
  };

  const openMenuFromKeyboard = () => {
    const target = (active && document.getElementById(optionId(active))) || listRef.current;
    if (!target) return;
    const r = target.getBoundingClientRect();
    target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 24, clientY: r.top + Math.min(r.height, 40) }));
    requestAnimationFrame(() => menuHost.current?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')?.focus());
  };

  const onListKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (renaming) return;
    const mod = e.ctrlKey || e.metaKey;
    const i = active ? shownIds.indexOf(active) : -1;
    const cols = columns();
    const k = e.key;
    if (k === "ArrowDown") (e.preventDefault(), moveActive(i < 0 ? 0 : i + cols, e));
    else if (k === "ArrowUp" && e.altKey) (e.preventDefault(), goUp());
    else if (k === "ArrowUp") (e.preventDefault(), moveActive(i < 0 ? 0 : i - cols, e));
    else if (k === "ArrowLeft" && e.altKey) (e.preventDefault(), goUp());
    else if (k === "ArrowRight" && view === "grid") (e.preventDefault(), moveActive(i + 1, e));
    else if (k === "ArrowLeft" && view === "grid") (e.preventDefault(), moveActive(Math.max(0, i - 1), e));
    else if (k === "Home") (e.preventDefault(), moveActive(0, e));
    else if (k === "End") (e.preventDefault(), moveActive(shownIds.length - 1, e));
    else if (k === "Enter" && active) (e.preventDefault(), open(index.get(active)!.node));
    else if (k === " " && active) {
      e.preventDefault();
      if (mod) setSel(selSet.has(active) ? sel.filter((x) => x !== active) : [...sel, active]);
      else setSel([active]);
      anchor.current = active;
    } else if (k === "Backspace") (e.preventDefault(), goUp());
    else if (k === "F2" && active) (e.preventDefault(), startRename(active));
    else if (k === "Delete") (e.preventDefault(), remove(sel));
    else if (k === "Escape" && sel.length) (e.preventDefault(), setSel([]));
    else if (mod && k.toLowerCase() === "a") (e.preventDefault(), setSel(shownIds));
    else if ((e.shiftKey && k === "F10") || k === "ContextMenu") (e.preventDefault(), openMenuFromKeyboard());
    else if (k.length === 1 && !mod && !e.altKey) {
      const now = Date.now();
      typed.current.str = now - typed.current.t > 700 ? k : typed.current.str + k;
      typed.current.t = now;
      const s = typed.current.str.toLowerCase();
      const ordered = [...shown.slice(i + (s.length === 1 ? 1 : 0)), ...shown.slice(0, i + (s.length === 1 ? 1 : 0))];
      const hit = ordered.find((n) => n.name.toLowerCase().startsWith(s));
      if (hit) {
        setActive(hit.id);
        setSel([hit.id]);
        anchor.current = hit.id;
      }
    }
  };

  // ---------- pointer drag to move ----------
  const onItemPointerDown = (e: React.PointerEvent, n: FileNode) => {
    if (readOnly || e.button !== 0 || e.pointerType === "touch" || renaming?.id === n.id) return;
    const ids = selSet.has(n.id) ? sel : [n.id];
    const start = { x: e.clientX, y: e.clientY };
    let started = false;
    let over: string | null = null;
    const move = (ev: PointerEvent) => {
      if (!started && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 6) return;
      if (!started) {
        started = true;
        if (!selSet.has(n.id)) {
          setSel([n.id]);
          anchor.current = n.id;
        }
      }
      setDrag({ ids, x: ev.clientX, y: ev.clientY });
      const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-drop]");
      const key = el?.dataset.drop ?? null;
      over = key && canDropRef.current(key, ids) ? key : null;
      setDropTarget(over);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (started) {
        suppressClick.current = true;
        setTimeout(() => (suppressClick.current = false), 0);
        if (over) moveToRef.current(ids, over);
      }
      setDrag(null);
      setDropTarget(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  const canDropRef = useRef(canDrop);
  const moveToRef = useRef(moveTo);
  canDropRef.current = canDrop;
  moveToRef.current = moveTo;

  // ---------- tree ----------
  const treeRows = useMemo(() => {
    const rows: { key: string; id: string | null; name: string; depth: number; hasKids: boolean; parentKey: string | null }[] = [];
    const hasFolders = (list?: FileNode[]) => !!list?.some((c) => c.type === "folder");
    rows.push({ key: ROOT, id: null, name: rootLabel, depth: 0, hasKids: hasFolders(tree), parentKey: null });
    const walk = (list: FileNode[], depth: number, parentKey: string) => {
      if (!expanded.has(parentKey)) return;
      [...list]
        .filter((n) => n.type === "folder")
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
        .forEach((n) => {
          rows.push({ key: n.id, id: n.id, name: n.name, depth, hasKids: hasFolders(n.children), parentKey });
          walk(n.children ?? [], depth + 1, n.id);
        });
    };
    walk(tree, 1, ROOT);
    return rows;
  }, [tree, expanded, rootLabel]);

  const toggleTree = (key: string, force?: boolean) =>
    setExpanded((s) => {
      const n = new Set(s);
      (force ?? !n.has(key)) ? n.add(key) : n.delete(key);
      return n;
    });

  const focusTree = (key: string) => {
    setTreeFocus(key);
    requestAnimationFrame(() => document.getElementById(treeId(key))?.focus());
  };

  const onTreeKey = (e: React.KeyboardEvent, i: number) => {
    const row = treeRows[i];
    const k = e.key;
    if (k === "ArrowDown") (e.preventDefault(), focusTree(treeRows[Math.min(treeRows.length - 1, i + 1)].key));
    else if (k === "ArrowUp") (e.preventDefault(), focusTree(treeRows[Math.max(0, i - 1)].key));
    else if (k === "Home") (e.preventDefault(), focusTree(treeRows[0].key));
    else if (k === "End") (e.preventDefault(), focusTree(treeRows[treeRows.length - 1].key));
    else if (k === "ArrowRight") {
      e.preventDefault();
      if (!row.hasKids) return;
      if (!expanded.has(row.key)) toggleTree(row.key, true);
      else if (treeRows[i + 1]?.parentKey === row.key) focusTree(treeRows[i + 1].key);
    } else if (k === "ArrowLeft") {
      e.preventDefault();
      if (row.hasKids && expanded.has(row.key)) toggleTree(row.key, false);
      else if (row.parentKey) focusTree(row.parentKey);
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      setCwd(row.id);
    }
  };

  // ---------- context menu ----------
  const targets = sel.length ? sel : [];
  const first = targets.length ? index.get(targets[0])?.node : undefined;
  const hasFiles = targets.some((id) => index.get(id)?.node.type === "file");
  const after = (fn: () => void) => () => {
    fn();
    requestAnimationFrame(() => listRef.current?.focus());
  };
  const menuItems: ContextMenuItem[] = targets.length
    ? [
        { label: "Open", icon: first?.type === "folder" ? FolderOpen : ExternalLink, shortcut: "Enter", disabled: targets.length !== 1, onSelect: after(() => first && open(first)) },
        { label: "Rename", icon: Pencil, shortcut: "F2", disabled: readOnly || targets.length !== 1, onSelect: () => first && startRename(first.id) },
        { label: "Duplicate", icon: Copy, disabled: readOnly, onSelect: after(() => duplicate(targets)) },
        { label: "Download", icon: Download, disabled: !hasFiles || (!onDownload && !targets.some((id) => index.get(id)?.node.url)), onSelect: after(() => download(targets)) },
        { type: "separator" },
        { label: "Delete", icon: Trash2, shortcut: "Del", destructive: true, disabled: readOnly, onSelect: after(() => remove(targets)) },
      ]
    : [
        { label: "New folder", icon: FolderPlus, disabled: readOnly, onSelect: createFolder },
        { label: "Select all", shortcut: "Ctrl+A", disabled: !shownIds.length, onSelect: after(() => setSel(shownIds)) },
      ];

  const onMenuKey = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.getAttribute("role") !== "menuitem") return;
    const items = [...(menuHost.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [])];
    const i = items.indexOf(t);
    if (e.key === "ArrowDown") (e.preventDefault(), items[(i + 1) % items.length]?.focus());
    else if (e.key === "ArrowUp") (e.preventDefault(), items[(i - 1 + items.length) % items.length]?.focus());
    else if (e.key === "Home") (e.preventDefault(), items[0]?.focus());
    else if (e.key === "End") (e.preventDefault(), items[items.length - 1]?.focus());
    else if (e.key === "Escape" || e.key === "Tab") requestAnimationFrame(() => listRef.current?.focus());
  };

  // ---------- details ----------
  const selNodes = sel.map((id) => index.get(id)?.node).filter((n): n is FileNode => !!n);
  const selSize = selNodes.reduce((a, n) => a + totalSize(n), 0);
  const folderNode = folderId ? index.get(folderId)?.node : undefined;
  const folderName = folderNode?.name ?? rootLabel;
  const here = childrenOf(folderId);
  const summary = sel.length
    ? `${sel.length} of ${shown.length} selected · ${fmtSize(selSize)}`
    : `${shown.length} item${shown.length === 1 ? "" : "s"}${query ? " found" : ""} · ${fmtSize(here.reduce((a, n) => a + totalSize(n), 0))}`;

  const sortButton = (key: SortKey, label: string, cls?: string) => {
    const on = sort.key === key;
    const Arrow = sort.dir === 1 ? ArrowUp : ArrowDown;
    return (
      <button
        type="button"
        onClick={() => setSort((s) => ({ key, dir: s.key === key ? ((s.dir * -1) as 1 | -1) : 1 }))}
        aria-label={`Sort by ${label}${on ? (sort.dir === 1 ? ", ascending" : ", descending") : ""}`}
        aria-pressed={on}
        className={cn(
          "inline-flex items-center gap-1 rounded-md px-1 py-0.5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
          on && "text-foreground",
          cls
        )}
      >
        {label}
        {on && <Arrow className="size-3" />}
      </button>
    );
  };

  const dropCls = (key: string) => dropTarget === key && "bg-primary/10 ring-2 ring-primary ring-inset";

  const renameInput = (n: FileNode, cls?: string) => (
    <span className={cn("relative block min-w-0 flex-1", cls)}>
      <input
        autoFocus
        aria-label={`Rename ${n.name}`}
        aria-invalid={!!renameError || undefined}
        aria-describedby={renameError ? `${uid}-rename-err` : undefined}
        value={renaming!.value}
        onChange={(e) => setRenaming({ id: n.id, value: e.target.value })}
        onFocus={(e) => {
          const dot = n.type === "file" ? e.target.value.lastIndexOf(".") : -1;
          e.target.setSelectionRange(0, dot > 0 ? dot : e.target.value.length);
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") (e.preventDefault(), !renameError && finishRename(true));
          else if (e.key === "Escape") (e.preventDefault(), finishRename(false));
        }}
        onBlur={() => finishRename(!renameError)}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className="h-6 w-full min-w-0 rounded-md border border-ring bg-background px-1.5 text-sm outline-none ring-[3px] ring-ring/25 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
      />
      {renameError && (
        <span id={`${uid}-rename-err`} role="alert" className="absolute left-0 top-full z-20 mt-1 whitespace-nowrap rounded-md bg-destructive px-2 py-1 text-xs text-white shadow">
          {renameError}
        </span>
      )}
    </span>
  );

  const itemProps = (n: FileNode) => ({
    id: optionId(n.id),
    role: "option" as const,
    "aria-selected": selSet.has(n.id),
    "data-drop": n.type === "folder" ? n.id : undefined,
    "data-active": active === n.id || undefined,
    onPointerDown: (e: React.PointerEvent) => onItemPointerDown(e, n),
    onClick: (e: React.MouseEvent) => {
      if (suppressClick.current) return;
      listRef.current?.focus({ preventScroll: true });
      selectClick(e, n.id);
    },
    onDoubleClick: () => open(n),
    onContextMenu: () => {
      setActive(n.id);
      if (!selSet.has(n.id)) {
        setSel([n.id]);
        anchor.current = n.id;
      }
    },
  });

  const itemBase = (n: FileNode) =>
    cn(
      "relative cursor-default select-none transition-colors",
      selSet.has(n.id) ? "bg-primary/10 text-foreground" : "hover:bg-accent/60",
      drag?.ids.includes(n.id) && "opacity-50",
      "data-[active]:group-focus-visible/list:outline-2 data-[active]:group-focus-visible/list:-outline-offset-2 data-[active]:group-focus-visible/list:outline-ring",
      dropCls(n.id)
    );

  return (
    <div className={cn("relative flex h-[560px] w-full min-w-0 overflow-hidden rounded-2xl border bg-card text-card-foreground", className)}>
      {/* Folder tree */}
      <div className="hidden w-56 shrink-0 flex-col border-r bg-muted/30 md:flex">
        <div
          ref={treeRef}
          role="tree"
          aria-label="Folders"
          className="flex-1 overflow-y-auto p-2 text-sm scrollbar-thin"
        >
          {treeRows.map((r, i) => {
            const tabStop = treeRows.some((x) => x.key === treeFocus) ? treeFocus : ROOT;
            const isOpen = expanded.has(r.key);
            const current = (r.id ?? null) === folderId;
            const Icon = r.id === null ? HardDrive : isOpen && r.hasKids ? FolderOpen : Folder;
            return (
              <div
                key={r.key}
                id={treeId(r.key)}
                role="treeitem"
                aria-level={r.depth + 1}
                aria-expanded={r.hasKids ? isOpen : undefined}
                aria-selected={current}
                aria-current={current ? "location" : undefined}
                tabIndex={tabStop === r.key ? 0 : -1}
                data-drop={r.key}
                onFocus={() => setTreeFocus(r.key)}
                onKeyDown={(e) => onTreeKey(e, i)}
                onClick={() => setCwd(r.id)}
                className={cn(
                  "flex h-8 cursor-default items-center gap-1.5 rounded-lg pr-2 transition-colors select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  current ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                  dropCls(r.key)
                )}
                style={{ paddingLeft: 4 + r.depth * 14 }}
              >
                <span
                  aria-hidden
                  onClick={(e) => {
                    e.stopPropagation();
                    if (r.hasKids) toggleTree(r.key);
                  }}
                  className={cn("grid size-5 shrink-0 place-items-center rounded hover:bg-accent", !r.hasKids && "invisible")}
                >
                  <ChevronRight className={cn("size-3.5 transition-transform", isOpen && "rotate-90")} />
                </span>
                <Icon className={cn("size-4 shrink-0", r.id !== null && "text-primary")} />
                <span className="truncate">{r.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b p-2.5">
          <Button size="icon-sm" variant="ghost" aria-label="Up one folder" disabled={!folderId} onClick={goUp}>
            <CornerLeftUp />
          </Button>
          <Breadcrumb
            className="min-w-0 flex-1"
            items={[{ label: rootLabel, icon: HardDrive }, ...path.map((p) => ({ label: p.name }))]}
            renderLink={(item, children) => {
              const target = item.label === rootLabel ? null : (path.find((p) => p.name === item.label)?.id ?? null);
              const key = target ?? ROOT;
              return (
                <button
                  type="button"
                  data-drop={key}
                  onClick={() => setCwd(target)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-1 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                    dropCls(key)
                  )}
                >
                  {children}
                </button>
              );
            }}
          />
          <div className="order-last w-full sm:order-none sm:w-48">
            <Input
              icon={Search}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSel([]);
                setActive(null);
              }}
              placeholder={`Search ${folderName}`}
              aria-label={`Search in ${folderName} and its subfolders`}
              className="h-8"
            />
          </div>
          <ToggleGroup
            size="sm"
            value={view}
            onValueChange={(v) => setView(v as FileExplorerView)}
            options={[
              { value: "list", icon: List, "aria-label": "List view" },
              { value: "grid", icon: LayoutGrid, "aria-label": "Grid view" },
            ]}
          />
          {!readOnly && (
            <Button size="sm" variant="outline" onClick={createFolder} aria-label="New folder">
              <FolderPlus />
              <span className="hidden sm:inline">New folder</span>
            </Button>
          )}
        </div>

        <div className="flex min-h-0 flex-1">
          <div ref={menuHost} onKeyDown={onMenuKey} className="flex min-h-0 min-w-0 flex-1 flex-col">
            <ContextMenu items={menuItems} className="flex min-h-0 flex-1 flex-col">
              {view === "list" && shown.length > 0 && (
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b px-4 py-1.5 text-xs text-muted-foreground sm:grid-cols-[minmax(0,1fr)_6rem_8rem]">
                  {sortButton("name", "Name", "-ml-1 justify-self-start")}
                  {sortButton("size", "Size", "hidden justify-self-end sm:inline-flex")}
                  {sortButton("modified", "Modified", "justify-self-end")}
                </div>
              )}
              <div
                ref={listRef}
                role="listbox"
                aria-multiselectable
                aria-label={query ? `Search results in ${folderName}` : `Contents of ${folderName}`}
                aria-activedescendant={active && shownIds.includes(active) ? optionId(active) : undefined}
                aria-orientation={view === "list" ? "vertical" : undefined}
                tabIndex={0}
                data-drop={folderId ?? ROOT}
                onKeyDown={onListKey}
                onFocus={(e) => {
                  if (e.target === e.currentTarget && !active && shownIds.length) setActive(sel[0] ?? shownIds[0]);
                }}
                onClick={(e) => {
                  if (e.target === e.currentTarget && !suppressClick.current) setSel([]);
                }}
                onContextMenu={(e) => {
                  if (e.target === e.currentTarget) setSel([]);
                }}
                className={cn(
                  "group/list min-h-0 flex-1 overflow-y-auto outline-none scrollbar-thin focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40",
                  view === "grid" ? "grid auto-rows-min grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2 p-3" : "py-1",
                  dropTarget === (folderId ?? ROOT) && "bg-primary/5"
                )}
              >
                {shown.length === 0 && (
                  <div role="presentation" className="grid h-full place-items-center p-4 [grid-column:1/-1]">
                    {query ? (
                      <EmptyState icon={SearchX} title="No matches" description={`Nothing in ${folderName} matches “${query}”.`} className="w-full max-w-sm border-0" />
                    ) : (
                      <EmptyState
                        icon={FolderOpen}
                        title="This folder is empty"
                        description={readOnly ? undefined : "Create a folder or drag files here from elsewhere."}
                        className="w-full max-w-sm border-0"
                        action={
                          !readOnly && (
                            <Button size="sm" variant="outline" onClick={createFolder}>
                              <FolderPlus /> New folder
                            </Button>
                          )
                        }
                      />
                    )}
                  </div>
                )}
                {view === "list"
                  ? shown.map((n) => {
                      const kids = n.children?.length ?? 0;
                      return (
                        <div
                          key={n.id}
                          {...itemProps(n)}
                          className={cn(
                            itemBase(n),
                            "mx-1.5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2.5 py-1.5 text-sm sm:grid-cols-[minmax(0,1fr)_6rem_8rem]"
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Thumb node={n} className={cn("size-7 shrink-0 rounded-md", isImage(n) && n.url ? "" : "bg-muted/70")} iconClass="size-4" />
                            {renaming?.id === n.id ? (
                              renameInput(n)
                            ) : (
                              <span className="grid min-w-0">
                                <span className="truncate font-medium">{n.name}</span>
                                {query && <span className="truncate text-xs text-muted-foreground">in {parentName(n.id)}</span>}
                              </span>
                            )}
                          </span>
                          <span className="hidden text-right text-xs tabular-nums text-muted-foreground sm:block">
                            {n.type === "folder" ? `${kids} item${kids === 1 ? "" : "s"}` : fmtSize(n.size ?? 0)}
                          </span>
                          <span className="text-right text-xs text-muted-foreground">{fmtModified(n.modified)}</span>
                        </div>
                      );
                    })
                  : shown.map((n) => (
                      <div
                        key={n.id}
                        {...itemProps(n)}
                        aria-label={n.name}
                        className={cn(itemBase(n), "grid content-start gap-1.5 rounded-xl p-2 text-center")}
                      >
                        <Thumb node={n} className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted/60" iconClass={n.type === "folder" ? "size-10 fill-primary/15" : "size-8"} />
                        {renaming?.id === n.id ? (
                          renameInput(n, "text-left")
                        ) : (
                          <span className="line-clamp-2 break-all text-xs font-medium">{n.name}</span>
                        )}
                      </div>
                    ))}
              </div>
            </ContextMenu>
          </div>

          {/* Details */}
          <aside aria-label="Details" className="hidden w-60 shrink-0 flex-col gap-4 overflow-y-auto border-l p-4 text-sm scrollbar-thin lg:flex">
            {selNodes.length === 1 ? (
              (() => {
                const n = selNodes[0];
                const kids = n.children?.length ?? 0;
                return (
                  <>
                    <Thumb
                      node={n}
                      className="aspect-[4/3] w-full overflow-hidden rounded-xl border bg-muted/60"
                      iconClass={n.type === "folder" ? "size-12 fill-primary/15" : "size-10"}
                    />
                    <div className="grid gap-0.5">
                      <p className="break-all font-semibold">{n.name}</p>
                      <p className="text-xs text-muted-foreground">{kindOf(n)}</p>
                    </div>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
                      <dt className="text-muted-foreground">Size</dt>
                      <dd className="text-right tabular-nums">{fmtSize(totalSize(n))}</dd>
                      {n.type === "folder" && (
                        <>
                          <dt className="text-muted-foreground">Contains</dt>
                          <dd className="text-right">{`${kids} item${kids === 1 ? "" : "s"}`}</dd>
                        </>
                      )}
                      <dt className="text-muted-foreground">Modified</dt>
                      <dd className="text-right">{fmtModified(n.modified)}</dd>
                      <dt className="text-muted-foreground">Location</dt>
                      <dd className="truncate text-right">{parentName(n.id)}</dd>
                    </dl>
                  </>
                );
              })()
            ) : selNodes.length > 1 ? (
              <>
                <div className="grid aspect-[4/3] w-full place-items-center rounded-xl border bg-muted/60 text-muted-foreground">
                  <span className="text-2xl font-semibold tabular-nums text-foreground">{selNodes.length}</span>
                </div>
                <div className="grid gap-0.5">
                  <p className="font-semibold">{selNodes.length} items selected</p>
                  <p className="text-xs text-muted-foreground">{fmtSize(selSize)} in total</p>
                </div>
                <ul className="grid gap-1 text-xs text-muted-foreground">
                  {Object.entries(
                    selNodes.reduce<Record<string, number>>((acc, n) => ((acc[kindOf(n)] = (acc[kindOf(n)] ?? 0) + 1), acc), {})
                  ).map(([k, c]) => (
                    <li key={k} className="flex justify-between gap-2">
                      <span className="truncate">{k}</span>
                      <span className="tabular-nums">{c}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <div className="grid aspect-[4/3] w-full place-items-center rounded-xl border bg-muted/60 text-primary">
                  {folderId ? <FolderOpen className="size-12 fill-primary/15" /> : <HardDrive className="size-10 text-muted-foreground" />}
                </div>
                <div className="grid gap-0.5">
                  <p className="break-all font-semibold">{folderName}</p>
                  <p className="text-xs text-muted-foreground">
                    {here.length} item{here.length === 1 ? "" : "s"} · {fmtSize(here.reduce((a, n) => a + totalSize(n), 0))}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">Select a file to see its details.</p>
              </>
            )}
          </aside>
        </div>

        <div className="flex items-center justify-between gap-2 border-t px-3 py-1.5 text-xs text-muted-foreground">
          <span className="truncate tabular-nums">{summary}</span>
          {selNodes.length === 1 && <span className="truncate lg:hidden">{kindOf(selNodes[0])}</span>}
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>

      {drag && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 flex items-center gap-1.5 rounded-lg border bg-popover px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-lg"
          style={{ left: drag.x + 12, top: drag.y + 12 }}
        >
          <File className="size-3.5 text-muted-foreground" />
          {drag.ids.length === 1 ? index.get(drag.ids[0])?.node.name : `${drag.ids.length} items`}
          {dropTarget && <span className="text-muted-foreground">→ {dropTarget === ROOT ? rootLabel : index.get(dropTarget)?.node.name}</span>}
        </div>
      )}
    </div>
  );
}
