"use client";

import { useState } from "react";
import { BarChart3, Bell, CreditCard, FolderKanban, Home, Inbox, Search, Settings, Users } from "lucide-react";
import { AppShell, AppShellNavItem } from "@/registry/ui/app-shell";
import { Avatar } from "@/registry/ui/avatar";
import { Badge } from "@/registry/ui/badge";
import { Button } from "@/registry/ui/button";
import { Input } from "@/registry/ui/input";
import { StatCard } from "@/registry/ui/stat-card";

const nav = [
  { label: "Overview", icon: Home },
  { label: "Inbox", icon: Inbox, badge: 4 },
  { label: "Projects", icon: FolderKanban },
  { label: "Reports", icon: BarChart3 },
  { label: "Customers", icon: Users },
  { label: "Billing", icon: CreditCard },
];

export default function AppShellDemo() {
  const [active, setActive] = useState("Overview");

  return (
    <AppShell
      contained
      height={520}
      storageKey="synccn-demo-shell"
      mobileBreakpoint={720}
      className="max-w-4xl"
      sidebar={({ collapsed }) => (
        <>
          <div className="flex h-14 shrink-0 items-center gap-2.5 border-b px-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">A</span>
            {!collapsed && <span className="truncate text-sm font-semibold">Acme Cloud</span>}
          </div>
          <div className="flex-1 overflow-y-auto p-2 scrollbar-none">
            {nav.map((it) => (
              <AppShellNavItem
                key={it.label}
                icon={it.icon}
                label={it.label}
                badge={it.badge}
                active={active === it.label}
                onSelect={() => setActive(it.label)}
              />
            ))}
          </div>
          <div className="border-t p-2">
            <AppShellNavItem icon={Settings} label="Settings" active={active === "Settings"} onSelect={() => setActive("Settings")} />
          </div>
        </>
      )}
      header={
        <>
          <div className="hidden w-full max-w-xs sm:block">
            <Input icon={Search} placeholder="Search customers…" aria-label="Search customers" />
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Button variant="ghost" size="icon-sm" aria-label="Notifications">
              <Bell />
            </Button>
            <Avatar name="Ana Ruiz" size="sm" status="online" />
          </div>
        </>
      }
      aside={
        <div className="grid gap-3 p-4">
          <p className="text-sm font-medium">Activity</p>
          {["Ana invited Theo", "Plan upgraded to Pro", "2 invoices paid"].map((t) => (
            <p key={t} className="text-xs text-muted-foreground">
              {t}
            </p>
          ))}
        </div>
      }
      footer={<span>Acme Cloud · region eu-west-1</span>}
    >
      <div className="grid gap-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold tracking-tight">{active}</h2>
          <Badge variant="soft">Pro plan</Badge>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <StatCard label="MRR" value="$48,290" change={12.4} trend={[12, 14, 13, 17, 16, 20, 22, 26]} />
          <StatCard label="Active seats" value="312" change={-2.1} trend={[30, 28, 31, 29, 27, 28, 26, 25]} />
        </div>
        <div className="grid gap-2 rounded-xl border p-4">
          <p className="text-sm font-medium">Recent deploys</p>
          {["web · 2 min ago", "api · 48 min ago", "worker · 3 h ago", "docs · yesterday"].map((d) => (
            <p key={d} className="text-sm text-muted-foreground">
              {d}
            </p>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Collapse the sidebar from the header, or narrow the preview to see it become a drawer.
        </p>
      </div>
    </AppShell>
  );
}
