"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { ConfirmHost, confirm } from "@/registry/ui/confirm";
import { toast } from "@/registry/ui/toast";

const initial = [
  { id: 1, name: "Q3 revenue report.pdf", size: "2.4 MB" },
  { id: 2, name: "Brand guidelines.fig", size: "18.1 MB" },
  { id: 3, name: "Customer list.csv", size: "640 KB" },
];

export default function ConfirmDemo() {
  const [rows, setRows] = useState(initial);
  const [dirty, setDirty] = useState(true);

  const remove = async (row: (typeof initial)[number]) => {
    const ok = await confirm({
      title: `Delete "${row.name}"?`,
      description: "It moves to the trash for 30 days, then it's gone for good.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (ok) {
      setRows((r) => r.filter((x) => x.id !== row.id));
      toast("File deleted");
    }
  };

  const discard = async () => {
    if (
      await confirm({
        title: "Discard changes?",
        description: "You've edited 3 fields. Those edits will be lost.",
        confirmLabel: "Discard",
        cancelLabel: "Keep editing",
      })
    )
      setDirty(false);
  };

  const deleteWorkspace = async () => {
    const ok = await confirm({
      title: "Delete workspace?",
      description: "Every project, file and member in acme-design is removed. This can't be undone.",
      confirmLabel: "Delete workspace",
      destructive: true,
      typeToConfirm: "acme-design",
      onConfirm: () =>
        new Promise((resolve, reject) =>
          setTimeout(() => (Math.random() < 0.5 ? reject(new Error("The server timed out. Try again.")) : resolve(null)), 1000)
        ),
    });
    if (ok) toast.error("Workspace deleted");
  };

  return (
    <div className="grid w-full max-w-md gap-4">
      <ul className="divide-y rounded-xl border bg-card">
        {rows.map((row) => (
          <li key={row.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
            <span className="min-w-0 flex-1 truncate font-medium">{row.name}</span>
            <span className="text-xs tabular-nums text-muted-foreground">{row.size}</span>
            <Button variant="ghost" size="icon-sm" aria-label={`Delete ${row.name}`} onClick={() => remove(row)}>
              <Trash2 />
            </Button>
          </li>
        ))}
        {!rows.length && (
          <li className="px-3 py-4 text-center text-sm text-muted-foreground">
            No files.{" "}
            <button type="button" className="text-primary underline-offset-4 hover:underline" onClick={() => setRows(initial)}>
              Restore
            </button>
          </li>
        )}
      </ul>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={() => (dirty ? discard() : setDirty(true))}>
          {dirty ? "Cancel editing" : "Make changes"}
        </Button>
        <Button variant="destructive" onClick={deleteWorkspace}>
          Delete workspace
        </Button>
      </div>
      <ConfirmHost />
    </div>
  );
}
