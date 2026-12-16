"use client";

import { BarChart3, Calendar, FileText, FolderOpen, Mail, MessageSquare, Palette, Settings, Users } from "lucide-react";
import { AppLauncher } from "@/registry/ui/app-launcher";
import { toast } from "@/registry/ui/toast";

const open = (name: string) => () => toast(`Opening ${name}`, { description: "Example only" });

export default function AppLauncherDemo() {
  return (
    <div className="flex h-96 w-full max-w-lg flex-col overflow-hidden rounded-2xl border bg-muted/30">
      <header className="flex items-center gap-2 border-b px-3 py-2">
        <span className="grid size-7 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">s</span>
        <span className="text-sm font-semibold">synccn</span>
        <span className="ml-auto" />
      <AppLauncher
        footer={{ label: "All apps", href: "#" }}
        apps={[
          { id: "mail", name: "Mail", icon: Mail, color: "oklch(0.6 0.17 255)", onSelect: open("Mail") },
          { id: "cal", name: "Calendar", icon: Calendar, color: "oklch(0.62 0.17 25)", onSelect: open("Calendar") },
          { id: "chat", name: "Chat", icon: MessageSquare, color: "oklch(0.62 0.15 160)", onSelect: open("Chat") },
          { id: "docs", name: "Docs", icon: FileText, color: "oklch(0.6 0.15 230)", onSelect: open("Docs") },
          { id: "files", name: "Files", icon: FolderOpen, color: "oklch(0.72 0.15 75)", onSelect: open("Files") },
          { id: "analytics", name: "Analytics", icon: BarChart3, color: "oklch(0.58 0.17 300)", onSelect: open("Analytics") },
          { id: "design", name: "Design", icon: Palette, color: "oklch(0.65 0.18 340)", onSelect: open("Design") },
          { id: "people", name: "People", icon: Users, color: "oklch(0.55 0.1 200)", onSelect: open("People") },
          { id: "admin", name: "Admin", icon: Settings, color: "oklch(0.45 0.02 265)", onSelect: open("Admin") },
        ]}
      />
      </header>
      <div aria-hidden className="grid flex-1 content-start gap-3 p-4">
        <div className="h-4 w-1/3 rounded bg-muted" />
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 rounded-xl border bg-card" />
          ))}
        </div>
        <div className="h-32 rounded-xl border bg-card" />
      </div>
    </div>
  );
}
