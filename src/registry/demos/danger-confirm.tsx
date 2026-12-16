"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { DangerConfirm } from "@/registry/ui/danger-confirm";

export default function DangerConfirmDemo() {
  const [open, setOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);
  return (
    <div className="grid w-full max-w-lg gap-3 rounded-2xl border border-destructive/30 p-5">
      <div>
        <p className="font-semibold">Danger zone</p>
        <p className="text-sm text-muted-foreground">{deleted ? "The project was deleted (not really, this is a demo)." : "Deleting a project removes its deployments, domains and logs."}</p>
      </div>
      <Button variant="destructive" className="justify-self-start" onClick={() => setOpen(true)} disabled={deleted}>
        <Trash2 /> Delete project
      </Button>
      <DangerConfirm
        open={open}
        onOpenChange={setOpen}
        title="Delete project"
        confirmText="synccn/web"
        description="This permanently deletes synccn/web for everyone on the team."
        consequences={["14 deployments and their previews", "2 custom domains", "30 days of logs"]}
        onConfirm={() => new Promise((r) => setTimeout(() => (setDeleted(true), r()), 900))}
      />
    </div>
  );
}
