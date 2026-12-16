"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, GitPullRequest, Rocket, UserPlus } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { NotificationStack, type StackNotice } from "@/registry/ui/notification-stack";

const ALL: StackNotice[] = [
  { id: "1", title: "Deploy finished", description: "web is live on production", icon: <Rocket className="size-4 text-primary" />, action: { label: "View", onClick: () => {} } },
  { id: "2", title: "Review requested", description: "Fix the date picker min date", icon: <GitPullRequest className="size-4" /> },
  { id: "3", title: "Usage at 80%", description: "Of this month's build minutes", icon: <AlertTriangle className="size-4 text-warning" /> },
  { id: "4", title: "New teammate", description: "synccn joined the workspace", icon: <UserPlus className="size-4" /> },
  { id: "5", title: "Backup complete", description: "Nightly database backup", icon: <CheckCircle2 className="size-4 text-success" /> },
];

export default function NotificationStackDemo() {
  const [notices, setNotices] = useState(ALL);
  return (
    <div className="grid w-full max-w-sm justify-items-center gap-6 pb-24">
      <NotificationStack notices={notices} onDismiss={(id) => setNotices((n) => n.filter((x) => x.id !== id))} />
      {notices.length === 0 && (
        <Button variant="outline" size="sm" onClick={() => setNotices(ALL)}>
          Bring them back
        </Button>
      )}
      <p className="text-center text-[13px] text-muted-foreground">Hover to fan out, dismiss the front card to see the next</p>
    </div>
  );
}
