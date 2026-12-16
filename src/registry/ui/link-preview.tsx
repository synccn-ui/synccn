"use client";

import type * as React from "react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface LinkPreviewProps {
  href: string;
  /** The link text. */
  children: React.ReactNode;
  /** Title in the preview. Defaults to the link's domain. */
  title?: string;
  /** One or two lines about the page. */
  description?: string;
  /** Picture at the top of the preview: an image URL or any element. */
  image?: string | React.ReactNode;
  /** Extra classes for the link. */
  className?: string;
}

/**
 * A link that shows a small preview card of where it goes (picture, title, description and
 * domain) when hovered or focused, so people know before they click.
 */
export function LinkPreview({ href, children, title, description, image, className }: LinkPreviewProps) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const uid = useId();
  let host = href;
  try {
    host = new URL(href).hostname.replace(/^www\./, "");
  } catch {
    // Relative links keep the href as their label.
  }
  const show = () => (clearTimeout(timer.current), (timer.current = setTimeout(() => setOpen(true), 180)));
  const hide = () => (clearTimeout(timer.current), (timer.current = setTimeout(() => setOpen(false), 120)));

  return (
    <span className="relative inline-block" onPointerEnter={show} onPointerLeave={hide}>
      <a
        href={href}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-describedby={open ? `${uid}-card` : undefined}
        className={cn("font-medium text-foreground underline decoration-muted-foreground/40 underline-offset-4 transition-colors hover:decoration-foreground", className)}
      >
        {children}
      </a>
      {open && (
        <span id={`${uid}-card`} role="tooltip" className="absolute bottom-full left-1/2 z-40 mb-2 grid w-64 max-w-[80vw] -translate-x-1/2 animate-in overflow-hidden rounded-xl border bg-popover text-left text-popover-foreground shadow-xl">
          {image && (typeof image === "string" ? <img src={image} alt="" className="aspect-[1.9] w-full object-cover" /> : <span className="block aspect-[1.9] w-full overflow-hidden">{image}</span>)}
          <span className="grid gap-1 p-3">
            <span className="text-sm font-medium leading-snug">{title ?? host}</span>
            {description && <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{description}</span>}
            <span className="text-[11px] text-muted-foreground">{host}</span>
          </span>
        </span>
      )}
    </span>
  );
}
