"use client";

import { useState } from "react";
import { Archive, CalendarClock, Clock, GitBranch, LayoutDashboard, ListTodo, Settings, Share2, Trash2, UserRound } from "lucide-react";
import { Badge } from "@/registry/ui/badge";
import { PageHeader } from "@/registry/ui/page-header";
import { TabsContent } from "@/registry/ui/tabs";

export default function PageHeaderDemo() {
  const [tab, setTab] = useState("overview");

  return (
    <div className="w-full max-w-4xl overflow-hidden rounded-2xl border">
      <PageHeader titleAs="h2"
        breadcrumb={[{ label: "Projects", href: "#" }, { label: "Acme website", href: "#" }, { label: "Redesign" }]}
        title="Website redesign"
        badge={
          <Badge variant="success" dot>
            In progress
          </Badge>
        }
        description="New marketing site, pricing page and docs theme. Ships before the launch event."
        meta={[
          { icon: UserRound, label: "Created by Ana" },
          { icon: Clock, label: "Updated 3 days ago" },
          { icon: GitBranch, label: "feat/redesign" },
          { icon: CalendarClock, label: "Due 14 Dec" },
        ]}
        secondaryActions={[
          { label: "Share", icon: Share2, onSelect: () => {} },
          { label: "Archive", icon: Archive, onSelect: () => {} },
          { label: "Delete", icon: Trash2, destructive: true, onSelect: () => {} },
        ]}
        primaryActions={[{ label: "New task", onSelect: () => {} }]}
        tabs={[
          { value: "overview", label: "Overview", icon: LayoutDashboard },
          { value: "tasks", label: "Tasks", icon: ListTodo, count: 18 },
          { value: "activity", label: "Activity", icon: Clock },
          { value: "settings", label: "Settings", icon: Settings },
        ]}
        tab={tab}
        onTabChange={setTab}
      >
        <div className="px-4 py-5 sm:px-6">
          <TabsContent value="overview" className="grid gap-3 sm:grid-cols-3">
            {[
              { k: "Open tasks", v: "18" },
              { k: "In review", v: "4" },
              { k: "Done this week", v: "11" },
            ].map((s) => (
              <div key={s.k} className="grid gap-1 rounded-xl border p-4">
                <p className="text-sm text-muted-foreground">{s.k}</p>
                <p className="text-2xl font-semibold tabular-nums">{s.v}</p>
              </div>
            ))}
          </TabsContent>
          <TabsContent value="tasks" className="grid gap-2">
            {["Rewrite pricing copy", "Dark mode tokens", "Docs theme pass", "Launch checklist"].map((t) => (
              <div key={t} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                {t}
                <Badge variant="secondary">Todo</Badge>
              </div>
            ))}
          </TabsContent>
          <TabsContent value="activity" className="grid gap-2 text-sm text-muted-foreground">
            <p>Ana moved 3 tasks to In review · 2 h ago</p>
            <p>Theo pushed 6 commits to feat/redesign · yesterday</p>
            <p>Mika commented on Docs theme pass · 2 days ago</p>
          </TabsContent>
          <TabsContent value="settings" className="text-sm text-muted-foreground">
            Visibility, members and integrations for this project.
          </TabsContent>
        </div>
      </PageHeader>
    </div>
  );
}
