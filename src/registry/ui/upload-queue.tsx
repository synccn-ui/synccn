"use client";

import type * as React from "react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, FileText, Pause, Play, RotateCw, Trash2, X, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

export type UploadStatus = "queued" | "uploading" | "paused" | "done" | "error" | "canceled";

export interface UploadContext {
  /** Report bytes sent so far. Call it as often as you like. */
  onProgress: (loaded: number, total?: number) => void;
  /** Aborted when the user pauses, cancels or removes the file. */
  signal: AbortSignal;
}

/** Your upload function. Resolve when the server accepts the file; reject with an Error to show its message. */
export type UploadFn = (file: File, ctx: UploadContext) => Promise<unknown>;

export interface UploadItem {
  /** Stable id for this entry. */
  id: string;
  /** The file being uploaded. */
  file: File;
  /** Where it is in the queue. */
  status: UploadStatus;
  /** Bytes sent. */
  loaded: number;
  /** Total bytes, usually the file size. */
  total: number;
  /** Bytes per second, smoothed. 0 when not uploading. */
  speed: number;
  /** Error message when status is "error". */
  error?: string;
  /** Whatever your upload function resolved with. */
  result?: unknown;
}

export interface UseUploadQueueOptions {
  /** Uploads one file. Use xhrUpload(url) for a ready-made one with progress. */
  upload: UploadFn;
  /**
   * How many files upload at the same time.
   * @default 3
   */
  concurrency?: number;
  /** Called when a file finishes. */
  onComplete?: (item: UploadItem) => void;
  /** Called when a file fails. */
  onError?: (item: UploadItem, error: unknown) => void;
}

export interface UploadQueueSummary {
  /** Files in the list. */
  count: number;
  /** Files finished. */
  done: number;
  /** Files that failed. */
  failed: number;
  /** Files still queued, uploading or paused. */
  active: number;
  /** Overall percentage, 0–100, by bytes, ignoring canceled files. */
  progress: number;
  /** Seconds left at the current speed, or null when unknown. */
  eta: number | null;
}

export interface UseUploadQueueResult extends UploadQueueSummary {
  /** Every entry, in the order added. */
  items: UploadItem[];
  /** Adds files to the queue; they start as soon as a slot is free. */
  add: (files: FileList | File[]) => void;
  /** Stops a file, keeping it in the list to resume. Resuming restarts it from the beginning. */
  pause: (id: string) => void;
  /** Puts a paused file back in the queue. */
  resume: (id: string) => void;
  /** Stops a file and marks it canceled. */
  cancel: (id: string) => void;
  /** Queues a failed or canceled file again. */
  retry: (id: string) => void;
  /** Queues every failed file again. */
  retryFailed: () => void;
  /** Stops a file if needed and removes it from the list. */
  remove: (id: string) => void;
  /** Removes finished, failed and canceled files. */
  clearFinished: () => void;
  /** Cancels everything and empties the list. */
  clear: () => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const ABORT = "__upload_stopped__";

/**
 * Runs uploads with a concurrency limit and tracks progress, speed and ETA per file.
 * Pausing aborts the request; resuming starts it again.
 */
export function useUploadQueue({ upload, concurrency = 3, onComplete, onError }: UseUploadQueueOptions): UseUploadQueueResult {
  const [items, setItems] = useState<UploadItem[]>([]);
  const ctrl = useRef(new Map<string, AbortController>());
  const cb = useRef({ upload, onComplete, onError });
  cb.current = { upload, onComplete, onError };
  const samples = useRef(new Map<string, { t: number; loaded: number }>());

  const patch = useCallback((id: string, p: Partial<UploadItem>) => setItems((list) => list.map((i) => (i.id === id ? { ...i, ...p } : i))), []);

  const start = useCallback(
    (item: UploadItem) => {
      const ac = new AbortController();
      ctrl.current.set(item.id, ac);
      samples.current.set(item.id, { t: performance.now(), loaded: 0 });
      const onProgress = (loaded: number, total?: number) => {
        if (ac.signal.aborted) return;
        const now = performance.now();
        const prev = samples.current.get(item.id);
        setItems((list) =>
          list.map((i) => {
            if (i.id !== item.id) return i;
            let speed = i.speed;
            if (prev && now - prev.t >= 250) {
              const inst = ((loaded - prev.loaded) / (now - prev.t)) * 1000;
              speed = speed ? speed * 0.7 + inst * 0.3 : inst;
              samples.current.set(item.id, { t: now, loaded });
            }
            return { ...i, loaded: Math.min(loaded, total ?? i.total), total: total ?? i.total, speed: Math.max(0, speed) };
          })
        );
      };
      Promise.resolve()
        .then(() => cb.current.upload(item.file, { onProgress, signal: ac.signal }))
        .then(
          (result) => {
            if (ac.signal.aborted) return;
            ctrl.current.delete(item.id);
            const done = { ...item, status: "done" as const, loaded: item.total, speed: 0, result };
            patch(item.id, { status: "done", loaded: item.total, speed: 0, result });
            cb.current.onComplete?.(done);
          },
          (err: unknown) => {
            if (ac.signal.aborted) return;
            ctrl.current.delete(item.id);
            const message = (err as Error)?.message || "Upload failed";
            patch(item.id, { status: "error", speed: 0, error: message });
            cb.current.onError?.({ ...item, status: "error", error: message }, err);
          }
        );
    },
    [patch]
  );

  // Fill free slots whenever the list changes.
  useEffect(() => {
    const running = items.filter((i) => i.status === "uploading").length;
    const free = Math.max(0, concurrency - running);
    if (!free) return;
    const next = items.filter((i) => i.status === "queued").slice(0, free);
    if (!next.length) return;
    setItems((list) => list.map((i) => (next.some((n) => n.id === i.id) ? { ...i, status: "uploading", loaded: 0, speed: 0, error: undefined } : i)));
    next.forEach(start);
  }, [items, concurrency, start]);

  useEffect(() => {
    const map = ctrl.current;
    return () => map.forEach((c) => c.abort(ABORT));
  }, []);

  const stop = (id: string) => {
    ctrl.current.get(id)?.abort(ABORT);
    ctrl.current.delete(id);
  };

  const add = useCallback((files: FileList | File[]) => {
    const next = [...files].map<UploadItem>((file) => ({ id: uid(), file, status: "queued", loaded: 0, total: file.size, speed: 0 }));
    setItems((list) => [...list, ...next]);
  }, []);

  const api = {
    add,
    pause: (id: string) => {
      stop(id);
      setItems((l) => l.map((i) => (i.id === id && (i.status === "uploading" || i.status === "queued") ? { ...i, status: "paused", speed: 0 } : i)));
    },
    resume: (id: string) => setItems((l) => l.map((i) => (i.id === id && i.status === "paused" ? { ...i, status: "queued", loaded: 0 } : i))),
    cancel: (id: string) => {
      stop(id);
      setItems((l) => l.map((i) => (i.id === id && i.status !== "done" ? { ...i, status: "canceled", speed: 0 } : i)));
    },
    retry: (id: string) =>
      setItems((l) => l.map((i) => (i.id === id && (i.status === "error" || i.status === "canceled") ? { ...i, status: "queued", loaded: 0, error: undefined } : i))),
    retryFailed: () => setItems((l) => l.map((i) => (i.status === "error" ? { ...i, status: "queued", loaded: 0, error: undefined } : i))),
    remove: (id: string) => {
      stop(id);
      setItems((l) => l.filter((i) => i.id !== id));
    },
    clearFinished: () => setItems((l) => l.filter((i) => i.status === "queued" || i.status === "uploading" || i.status === "paused")),
    clear: () => {
      ctrl.current.forEach((c) => c.abort(ABORT));
      ctrl.current.clear();
      setItems([]);
    },
  };

  const summary = useMemo<UploadQueueSummary>(() => {
    const counted = items.filter((i) => i.status !== "canceled");
    const total = counted.reduce((s, i) => s + i.total, 0);
    const loaded = counted.reduce((s, i) => s + (i.status === "done" ? i.total : i.loaded), 0);
    const speed = items.reduce((s, i) => s + (i.status === "uploading" ? i.speed : 0), 0);
    const left = counted.filter((i) => i.status === "uploading" || i.status === "queued").reduce((s, i) => s + i.total - i.loaded, 0);
    return {
      count: items.length,
      done: items.filter((i) => i.status === "done").length,
      failed: items.filter((i) => i.status === "error").length,
      active: items.filter((i) => i.status === "queued" || i.status === "uploading" || i.status === "paused").length,
      progress: total ? (loaded / total) * 100 : 0,
      eta: speed > 0 && left > 0 ? left / speed : null,
    };
  }, [items]);

  return { items, ...summary, ...api };
}

export interface XhrUploadOptions {
  /**
   * HTTP method.
   * @default "POST"
   */
  method?: string;
  /**
   * Form field name for the file. Ignored when `raw` is true.
   * @default "file"
   */
  field?: string;
  /** Extra form fields sent with the file. */
  data?: Record<string, string>;
  /** Request headers, e.g. Authorization. A function is called per file. */
  headers?: Record<string, string> | ((file: File) => Record<string, string>);
  /** Send the file as the raw body instead of multipart form data (e.g. presigned S3 PUT). */
  raw?: boolean;
  /** Send cookies on cross-origin requests. */
  withCredentials?: boolean;
}

/**
 * Builds an upload function for useUploadQueue that sends each file with XMLHttpRequest, so
 * upload progress is reported. Resolves with the parsed JSON response (or text).
 */
export function xhrUpload(url: string | ((file: File) => string), opts: XhrUploadOptions = {}): UploadFn {
  const { method = "POST", field = "file", data, headers, raw = false, withCredentials = false } = opts;
  return (file, { onProgress, signal }) =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, typeof url === "function" ? url(file) : url);
      xhr.withCredentials = withCredentials;
      const h = typeof headers === "function" ? headers(file) : headers;
      if (h) Object.entries(h).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.upload.onprogress = (e) => onProgress(e.loaded, e.lengthComputable ? e.total : undefined);
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(xhr.responseText ? JSON.parse(xhr.responseText) : null);
          } catch {
            resolve(xhr.responseText);
          }
        } else reject(new Error(`Upload failed (${xhr.status}${xhr.statusText ? ` ${xhr.statusText}` : ""})`));
      };
      xhr.onerror = () => reject(new Error("Network error. Check your connection."));
      xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
      if (signal.aborted) return xhr.abort();
      signal.addEventListener("abort", () => xhr.abort(), { once: true });
      if (raw) {
        if (file.type) xhr.setRequestHeader("Content-Type", file.type);
        xhr.send(file);
      } else {
        const body = new FormData();
        if (data) Object.entries(data).forEach(([k, v]) => body.append(k, v));
        body.append(field, file, file.name);
        xhr.send(body);
      }
    });
}

const bytes = (b: number) =>
  b < 1024 ? `${Math.round(b)} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : b < 1073741824 ? `${(b / 1048576).toFixed(1)} MB` : `${(b / 1073741824).toFixed(2)} GB`;
const duration = (s: number) => {
  const sec = Math.max(1, Math.round(s));
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m ${sec % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-3.5"
    >
      {children}
    </button>
  );
}

function Row({ item, q }: { item: UploadItem; q: UseUploadQueueResult }) {
  const pct = item.total ? (item.loaded / item.total) * 100 : item.status === "done" ? 100 : 0;
  const name = item.file.name;
  let detail: React.ReactNode;
  if (item.status === "uploading")
    detail = (
      <>
        {Math.round(pct)}% · {bytes(item.loaded)} of {bytes(item.total)}
        {item.speed > 0 && (
          <>
            {" "}
            · {bytes(item.speed)}/s
            {item.total > item.loaded && <> · {duration((item.total - item.loaded) / item.speed)} left</>}
          </>
        )}
      </>
    );
  else if (item.status === "queued") detail = "Waiting…";
  else if (item.status === "paused") detail = `Paused · ${bytes(item.total)}`;
  else if (item.status === "done") detail = bytes(item.total);
  else if (item.status === "canceled") detail = "Canceled";
  else detail = <span className="text-destructive">{item.error}</span>;

  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground [&_svg]:size-4",
          item.status === "done" && "bg-success/12 text-success",
          item.status === "error" && "bg-destructive/12 text-destructive"
        )}
        aria-hidden
      >
        {item.status === "done" ? <Check /> : item.status === "error" ? <AlertCircle /> : item.status === "uploading" ? <Loader2 className="animate-spin" /> : <FileText />}
      </span>
      <div className="grid min-w-0 flex-1 gap-1">
        <span className={cn("truncate text-sm font-medium", item.status === "canceled" && "text-muted-foreground line-through")}>{name}</span>
        {(item.status === "uploading" || item.status === "paused") && (
          <div
            role="progressbar"
            aria-label={`Uploading ${name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct)}
            className="h-1 overflow-hidden rounded-full bg-muted"
          >
            <div
              className={cn("h-full rounded-full transition-[width] duration-200", item.status === "paused" ? "bg-muted-foreground/50" : "bg-primary")}
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
        <span className="truncate text-xs tabular-nums text-muted-foreground">{detail}</span>
      </div>
      <div className="flex shrink-0 items-center">
        {item.status === "uploading" && (
          <IconButton label={`Pause ${name}`} onClick={() => q.pause(item.id)}>
            <Pause />
          </IconButton>
        )}
        {item.status === "paused" && (
          <IconButton label={`Resume ${name}`} onClick={() => q.resume(item.id)}>
            <Play />
          </IconButton>
        )}
        {(item.status === "error" || item.status === "canceled") && (
          <IconButton label={`Retry ${name}`} onClick={() => q.retry(item.id)}>
            <RotateCw />
          </IconButton>
        )}
        {item.status === "uploading" || item.status === "queued" || item.status === "paused" ? (
          <IconButton label={`Cancel ${name}`} onClick={() => q.cancel(item.id)}>
            <X />
          </IconButton>
        ) : (
          <IconButton label={`Remove ${name}`} onClick={() => q.remove(item.id)}>
            <Trash2 />
          </IconButton>
        )}
      </div>
    </li>
  );
}

export interface UploadQueueProps {
  /** The value returned by useUploadQueue(). */
  queue: UseUploadQueueResult;
  /**
   * "floating" sits at the bottom right of the window like Google Drive's uploader; "inline" sits where you put it.
   * @default "floating"
   */
  variant?: "floating" | "inline";
  /** Starts collapsed to just the header. */
  defaultCollapsed?: boolean;
  /** Shows a close button once nothing is in progress. Called after the list is cleared. */
  onClose?: () => void;
  /** Lets people drop files onto the panel to add them. */
  droppable?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * The uploads panel: overall progress in a collapsible header, and per-file progress, speed and
 * ETA with pause, resume, cancel, retry and remove. Pair it with useUploadQueue().
 */
export function UploadQueue({ queue: q, variant = "floating", defaultCollapsed = false, onClose, droppable = false, className }: UploadQueueProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const listId = useId();
  const [over, setOver] = useState(false);
  const [announce, setAnnounce] = useState("");
  const prev = useRef({ done: 0, failed: 0 });
  useEffect(() => {
    if (q.done > prev.current.done && q.active === 0) setAnnounce(`${q.done} of ${q.count} uploads complete${q.failed ? `, ${q.failed} failed` : ""}.`);
    else if (q.failed > prev.current.failed) setAnnounce(`${q.failed} upload${q.failed === 1 ? "" : "s"} failed.`);
    prev.current = { done: q.done, failed: q.failed };
  }, [q.done, q.failed, q.active, q.count]);

  if (!q.count && variant === "floating") return null;
  const busy = q.active > 0;
  const title = busy
    ? `Uploading ${q.active} file${q.active === 1 ? "" : "s"}`
    : q.failed
      ? `${q.failed} upload${q.failed === 1 ? "" : "s"} failed`
      : q.count
        ? `${q.done} upload${q.done === 1 ? "" : "s"} complete`
        : "No uploads";

  return (
    <section
      aria-label="Uploads"
      onDragOver={
        droppable
          ? (e) => {
              e.preventDefault();
              setOver(true);
            }
          : undefined
      }
      onDragLeave={droppable ? () => setOver(false) : undefined}
      onDrop={
        droppable
          ? (e) => {
              e.preventDefault();
              setOver(false);
              if (e.dataTransfer.files.length) q.add(e.dataTransfer.files);
            }
          : undefined
      }
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border bg-popover text-popover-foreground",
        over && "border-primary ring-[3px] ring-ring/25",
        variant === "floating" ? "fixed bottom-4 right-4 z-[90] w-[calc(100%-2rem)] max-w-sm animate-in shadow-xl shadow-black/10" : "w-full shadow-sm",
        className
      )}
    >
      <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2">
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-controls={listId}
          onClick={() => setCollapsed((c) => !c)}
          className="-mx-1 flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 text-left focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-sm font-semibold">{title}</span>
            {busy && (
              <span className="truncate text-xs tabular-nums text-muted-foreground">
                {Math.round(q.progress)}%{q.eta !== null && ` · ${duration(q.eta)} left`}
              </span>
            )}
          </span>
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", collapsed && "rotate-180")} aria-hidden />
          <span className="sr-only">{collapsed ? "Expand" : "Collapse"}</span>
        </button>
        {q.failed > 0 && (
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={q.retryFailed}>
            <RotateCw /> Retry all failed
          </Button>
        )}
        {onClose && !busy && q.count > 0 && (
          <IconButton
            label="Close uploads"
            onClick={() => {
              q.clear();
              onClose();
            }}
          >
            <X />
          </IconButton>
        )}
      </div>
      {busy && (
        <div
          role="progressbar"
          aria-label="Overall upload progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(q.progress)}
          className="h-0.5 bg-muted"
        >
          <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${q.progress}%` }} />
        </div>
      )}
      <ul id={listId} hidden={collapsed} className={cn("divide-y overflow-y-auto", variant === "floating" && "max-h-80")}>
        {q.items.map((item) => (
          <Row key={item.id} item={item} q={q} />
        ))}
        {!q.count && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Files you add show up here.</li>}
      </ul>
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </section>
  );
}
