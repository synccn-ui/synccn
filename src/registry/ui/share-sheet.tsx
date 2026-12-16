"use client";

import type * as React from "react";
import { cloneElement, useCallback, useEffect, useRef, useState } from "react";
import { Check, Link2, Mail, MessageCircle, Share2 } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { useMediaQuery } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Drawer } from "@/registry/ui/drawer";
import { Popover, PopoverContent } from "@/registry/ui/popover";

export type ShareTarget = "x" | "linkedin" | "facebook" | "reddit" | "whatsapp" | "email" | "copy" | "native";

export interface ShareSheetProps {
  /** The link being shared. */
  url: string;
  /** Headline used as the post or email subject. */
  title?: string;
  /** Extra text put before the link where the target supports it. */
  text?: string;
  /**
   * Which targets to offer, in order.
   * @default ["x", "linkedin", "facebook", "reddit", "whatsapp", "email"]
   */
  targets?: Exclude<ShareTarget, "copy" | "native">[];
  /**
   * Uses the system share sheet when the browser has one, instead of opening the panel.
   * @default true
   */
  native?: boolean;
  /** Called with the target the person picked, including "native" and "copy". */
  onShare?: (target: ShareTarget) => void;
  /** Replaces the default trigger. Pass a single element; it gets onClick and aria props. */
  children?: React.ReactElement<{ onClick?: (e: React.MouseEvent) => void }>;
  /** Extra classes for the root element. */
  className?: string;
}

/** Brand glyphs lucide doesn't ship, drawn small enough to sit next to its icons. */
const XIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M18.9 2H22l-6.77 7.73L23 22h-6.9l-4.6-6.3L5.9 22H2.8l7.2-8.23L1.7 2h6.9l4.3 5.9L18.9 2Zm-1.1 18h1.7L7.3 3.8H5.5L17.8 20Z" />
  </svg>
);
const LinkedInIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6 0h3.8v1.7h.05A4.2 4.2 0 0 1 16.6 8.7c3 0 4.4 1.9 4.4 5.3V21h-4v-6.1c0-1.5-.5-2.5-1.9-2.5-1.1 0-1.8.75-2.05 1.5-.1.25-.15.6-.15 1V21H9V9Z" />
  </svg>
);
const FacebookIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v6.99A10 10 0 0 0 22 12Z" />
  </svg>
);
const RedditIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M22 11.3a2.2 2.2 0 0 0-3.72-1.58 10.9 10.9 0 0 0-5.3-1.63l1.05-3.3 2.8.63a1.65 1.65 0 1 0 .2-1.17l-3.4-.76a.6.6 0 0 0-.7.4l-1.3 4.14a11 11 0 0 0-5.63 1.65A2.2 2.2 0 1 0 3.5 13.3c-.02.23-.03.46-.03.7 0 3.46 3.82 6.26 8.53 6.26s8.53-2.8 8.53-6.26c0-.23-.01-.45-.03-.67A2.2 2.2 0 0 0 22 11.3ZM8.4 12.9a1.3 1.3 0 1 1 1.3 1.3 1.3 1.3 0 0 1-1.3-1.3Zm7.1 4.02c-.98.98-2.84 1.06-3.49 1.06s-2.51-.08-3.48-1.06a.38.38 0 0 1 .54-.54c.61.61 1.92.83 2.94.83s2.34-.22 2.95-.83a.38.38 0 0 1 .54.54Zm-.2-2.72a1.3 1.3 0 1 1 1.3-1.3 1.3 1.3 0 0 1-1.3 1.3Z" />
  </svg>
);

const targetMeta: Record<Exclude<ShareTarget, "copy" | "native">, { label: string; icon: React.ElementType; tint: string; href: (p: { url: string; title: string; text: string }) => string }> = {
  x: { label: "X", icon: XIcon, tint: "text-foreground", href: ({ url, text, title }) => `https://x.com/intent/post?text=${encodeURIComponent(text || title)}&url=${encodeURIComponent(url)}` },
  linkedin: { label: "LinkedIn", icon: LinkedInIcon, tint: "text-[oklch(0.55_0.13_245)]", href: ({ url }) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
  facebook: { label: "Facebook", icon: FacebookIcon, tint: "text-[oklch(0.55_0.17_265)]", href: ({ url }) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  reddit: { label: "Reddit", icon: RedditIcon, tint: "text-[oklch(0.62_0.21_35)]", href: ({ url, title }) => `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}` },
  whatsapp: { label: "WhatsApp", icon: MessageCircle, tint: "text-success", href: ({ url, title, text }) => `https://wa.me/?text=${encodeURIComponent(`${text || title} ${url}`.trim())}` },
  email: { label: "Email", icon: Mail, tint: "text-muted-foreground", href: ({ url, title, text }) => `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text ? `${text}\n\n` : ""}${url}`)}` },
};

const DEFAULT_TARGETS: Exclude<ShareTarget, "copy" | "native">[] = ["x", "linkedin", "facebook", "reddit", "whatsapp", "email"];

/** True when the browser can open the system share sheet. Always false while server rendering. */
export function canShareNatively(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

interface PanelProps {
  url: string;
  title: string;
  text: string;
  targets: Exclude<ShareTarget, "copy" | "native">[];
  copied: boolean;
  onCopy: () => void;
  onPick: (target: ShareTarget) => void;
}

function SharePanel({ url, title, text, targets, copied, onCopy, onPick }: PanelProps) {
  return (
    <div className="grid gap-3">
      <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {targets.map((t) => {
          const meta = targetMeta[t];
          const Icon = meta.icon;
          return (
            <li key={t}>
              <a
                href={meta.href({ url, title, text })}
                target={t === "email" ? undefined : "_blank"}
                rel="noopener noreferrer"
                onClick={() => onPick(t)}
                className="grid h-20 place-items-center gap-1.5 rounded-lg border bg-background px-1 text-[11px] font-medium no-underline transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Icon className={cn("size-5", meta.tint)} />
                <span className="truncate">{meta.label}</span>
              </a>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-1.5">
        <span className="min-w-0 flex-1 truncate px-1.5 font-mono text-xs text-muted-foreground">{url}</span>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border bg-background px-2.5 text-xs font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {copied ? <Check className="size-3.5 text-success" /> : <Link2 className="size-3.5" />}
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {copied ? "Link copied to the clipboard" : ""}
      </p>
    </div>
  );
}

/**
 * A share button that hands off to the system share sheet when the browser has one, and
 * otherwise opens a panel with copy link, and social targets.
 */
export function ShareSheet({ url, title = "", text = "", targets = DEFAULT_TARGETS, native = true, onShare, children, className }: ShareSheetProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const isMobile = useMediaQuery("(max-width: 639px)");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const share = useRef(onShare);
  share.current = onShare;

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const copy = useCallback(async () => {
    if (!(await copyText(url))) return;
    setCopied(true);
    share.current?.("copy");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  }, [url]);

  const pick = useCallback((target: ShareTarget) => {
    share.current?.(target);
    setOpen(false);
  }, []);

  const onTrigger = async (e: React.MouseEvent) => {
    if (native && canShareNatively()) {
      e.preventDefault();
      try {
        await navigator.share({ url, ...(title && { title }), ...(text && { text }) });
        share.current?.("native");
        return;
      } catch (err) {
        // Dismissing the system sheet is a choice; anything else (blocked, unsupported data) falls back to the panel.
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    setOpen((o) => !o);
  };

  const panel = (
    <SharePanel url={url} title={title} text={text} targets={targets} copied={copied} onCopy={copy} onPick={pick} />
  );

  const trigger = children ? (
    cloneElement(children, {
      "aria-haspopup": "dialog",
      "aria-expanded": open,
      onClick: (e: React.MouseEvent) => {
        children.props.onClick?.(e);
        onTrigger(e);
      },
    } as Partial<typeof children.props>)
  ) : (
    <button
      type="button"
      onClick={onTrigger}
      aria-haspopup="dialog"
      aria-expanded={open}
      className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-background px-3.5 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Share2 className="size-4" />
      Share
    </button>
  );

  if (isMobile) {
    return (
      <span className={cn("inline-flex", className)}>
        {trigger}
        <Drawer open={open} onOpenChange={setOpen} title={title ? `Share "${title}"` : "Share"} description="Pick where this link should go.">
          {panel}
        </Drawer>
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen} className={className}>
      {trigger}
      <PopoverContent align="end" aria-label={title ? `Share ${title}` : "Share"} className="w-[320px] max-w-[calc(100vw-2rem)]">
        {panel}
      </PopoverContent>
    </Popover>
  );
}
