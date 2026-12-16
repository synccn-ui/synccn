"use client";

import type * as React from "react";
import { useEffect, useMemo } from "react";
import { FileArchive, FileAudio, FileCode2, FileSpreadsheet, FileText, FileVideo, Loader2, Paperclip, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Attachment {
  id: string;
  name: string;
  /** Size in bytes. */
  size?: number;
  /** MIME type, used to pick an icon. */
  type?: string;
  /** Image to show, such as an object URL or a remote thumbnail. */
  preview?: string;
  /** Upload progress from 0 to 100; shows a ring while below 100. */
  progress?: number;
  /** Shows the attachment in an error state with this message. */
  error?: string;
}

export interface AttachmentsProps {
  items: Attachment[];
  /** Shows a remove button on each item. */
  onRemove?: (id: string) => void;
  /** Called when an item is clicked, e.g. to open a preview. */
  onOpen?: (item: Attachment) => void;
  /**
   * "chip" is compact for prompt boxes; "card" shows a bigger preview for messages.
   * @default "chip"
   */
  variant?: "chip" | "card";
  /** Extra classes for the root element. */
  className?: string;
}

export const formatBytes = (b = 0) => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(1)} MB`);

const iconFor = (a: Attachment): React.ElementType => {
  const t = a.type ?? "";
  const ext = a.name.split(".").pop()?.toLowerCase() ?? "";
  if (t.startsWith("audio/")) return FileAudio;
  if (t.startsWith("video/")) return FileVideo;
  if (/zip|tar|gz|rar/.test(t + ext)) return FileArchive;
  if (/csv|xls|sheet/.test(t + ext)) return FileSpreadsheet;
  if (/^(ts|tsx|js|jsx|json|py|go|rs|css|html|md|yml|yaml|sh)$/.test(ext)) return FileCode2;
  if (/pdf|doc|txt|rtf/.test(t + ext)) return FileText;
  return Paperclip;
};

/**
 * File and image attachments for chat and prompt boxes: thumbnails for images, file-type
 * icons for the rest, upload progress, errors and remove buttons.
 */
export function Attachments({ items, onRemove, onOpen, variant = "chip", className }: AttachmentsProps) {
  if (!items.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Attachments">
      {items.map((a) => {
        const Icon = iconFor(a);
        const busy = a.progress !== undefined && a.progress < 100 && !a.error;
        const ext = a.name.includes(".") ? a.name.split(".").pop()!.toUpperCase() : "FILE";
        const body =
          variant === "card" && a.preview ? (
            <span className="block size-24 overflow-hidden rounded-xl border bg-muted">
              <img src={a.preview} alt={a.name} className="size-full object-cover" />
            </span>
          ) : (
            <span className={cn("flex h-12 max-w-60 items-center gap-2.5 rounded-xl border bg-card py-1.5 pl-1.5 pr-3 text-left", a.error && "border-destructive/50 bg-destructive/5")}>
              <span className={cn("relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg", a.preview ? "bg-muted" : a.error ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary")}>
                {a.preview ? <img src={a.preview} alt="" className="size-full object-cover" /> : <Icon className="size-4" />}
                {busy && (
                  <span className="absolute inset-0 grid place-items-center bg-background/70">
                    <svg viewBox="0 0 36 36" className="size-7 -rotate-90" aria-hidden>
                      <circle cx="18" cy="18" r="15" fill="none" stroke="var(--muted)" strokeWidth="4" />
                      <circle cx="18" cy="18" r="15" fill="none" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(a.progress! / 100) * 94.2} 94.2`} className="transition-[stroke-dasharray] duration-300" />
                    </svg>
                  </span>
                )}
              </span>
              <span className="grid min-w-0 leading-tight">
                <span className="truncate text-[13px] font-medium">{a.name}</span>
                <span className={cn("truncate text-[11px]", a.error ? "text-destructive" : "text-muted-foreground")}>
                  {a.error ?? (busy ? `Uploading ${Math.round(a.progress!)}%` : [ext, a.size !== undefined && formatBytes(a.size)].filter(Boolean).join(" · "))}
                </span>
              </span>
            </span>
          );
        return (
          <li key={a.id} className="group relative animate-in">
            {onOpen ? (
              <button type="button" onClick={() => onOpen(a)} className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30" aria-label={`Open ${a.name}`}>
                {body}
              </button>
            ) : (
              body
            )}
            {onRemove && (
              <button type="button" onClick={() => onRemove(a.id)} aria-label={`Remove ${a.name}`} className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full border bg-background text-muted-foreground shadow-sm transition-opacity hover:text-foreground focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                {busy ? <Loader2 className="size-3 animate-spin" /> : <X className="size-3" />}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Turns picked or pasted files into attachments with object-URL previews, and frees the URLs on unmount. */
export function useAttachmentPreviews(files: File[]) {
  const items = useMemo(
    () =>
      files.map((f, i) => ({
        id: `${f.name}-${f.size}-${i}`,
        name: f.name,
        size: f.size,
        type: f.type,
        preview: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined,
      })),
    [files]
  );
  useEffect(() => () => items.forEach((a) => a.preview && URL.revokeObjectURL(a.preview)), [items]);
  return items;
}
