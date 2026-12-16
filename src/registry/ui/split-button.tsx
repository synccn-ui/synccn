"use client";

import type * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, type ButtonVariant } from "@/registry/ui/button";
import { DropdownMenu, type DropdownMenuItem } from "@/registry/ui/dropdown-menu";

export interface SplitButtonProps {
  /** The main action's label. */
  children: React.ReactNode;
  /** Runs the main action. */
  onClick?: () => void;
  /** Other actions in the menu. */
  items: DropdownMenuItem[];
  /** @default "default" */
  variant?: ButtonVariant;
  /** @default "default" */
  size?: "sm" | "default" | "lg";
  /** Disables both halves. */
  disabled?: boolean;
  /**
   * Accessible name for the menu half.
   * @default "More options"
   */
  menuLabel?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A main action with related ones tucked into a menu, like "Merge pull request ▾" or
 * "Save ▾ Save as draft". Both halves are real buttons with their own focus.
 */
export function SplitButton({ children, onClick, items, variant = "default", size = "default", disabled, menuLabel = "More options", className }: SplitButtonProps) {
  return (
    <div className={cn("inline-flex", className)}>
      <Button variant={variant} size={size} onClick={onClick} disabled={disabled} className="rounded-r-none focus-visible:z-10">
        {children}
      </Button>
      <DropdownMenu
        align="end"
        items={items}
        trigger={
          <Button variant={variant} size={size} disabled={disabled} aria-label={menuLabel} aria-haspopup="menu" className={cn("rounded-l-none border-l px-2 focus-visible:z-10", variant === "default" ? "border-primary-foreground/20" : variant === "outline" ? "-ml-px" : "border-border")}>
            <ChevronDown />
          </Button>
        }
      />
    </div>
  );
}
