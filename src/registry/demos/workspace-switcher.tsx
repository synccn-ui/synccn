"use client";

import { Home, Inbox, Layers, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/registry/ui/toast";
import { WorkspaceSwitcher } from "@/registry/ui/workspace-switcher";

export default function WorkspaceSwitcherDemo() {
  return (
    <div className="flex h-80 w-64 flex-col gap-3 rounded-2xl border bg-muted/30 p-2">
      <WorkspaceSwitcher
        onCreate={() => toast("Create workspace", { description: "Example only" })}
        workspaces={[
          { id: "s", name: "synccn", meta: "Pro · 12 members", color: "oklch(0.55 0.17 265)" },
          { id: "lab", name: "synccn Labs", meta: "Free · 3 members", color: "oklch(0.62 0.15 160)" },
          { id: "oss", name: "Open source", meta: "Free · 48 members", color: "oklch(0.65 0.16 40)" },
          { id: "personal", name: "Personal", meta: "Hobby", color: "oklch(0.5 0.02 265)" },
        ]}
      />
      <nav aria-label="Example sidebar" className="grid gap-0.5 px-1 text-sm text-muted-foreground">
        {[
          [Home, "Home"],
          [Inbox, "Inbox"],
          [Layers, "Projects"],
          [Settings, "Settings"],
        ].map(([Icon, label], i) => {
          const I = Icon as typeof Home;
          return (
            <span key={label as string} className={cn("flex h-8 items-center gap-2 rounded-md px-2", i === 0 && "bg-accent text-foreground")}>
              <I className="size-4" /> {label as string}
            </span>
          );
        })}
      </nav>
      <p className="mt-auto px-2 pb-1 text-xs text-muted-foreground">Try ⌘1 to ⌘4</p>
    </div>
  );
}
