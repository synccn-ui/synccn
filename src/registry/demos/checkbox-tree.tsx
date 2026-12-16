"use client";

import { useState } from "react";
import { CheckboxTree } from "@/registry/ui/checkbox-tree";

export default function CheckboxTreeDemo() {
  const [value, setValue] = useState(["proj.read", "proj.create", "billing.read"]);
  return (
    <div className="grid w-full max-w-sm gap-3 rounded-2xl border bg-card p-4">
      <p className="text-sm font-semibold">API key permissions</p>
      <CheckboxTree
        value={value}
        onValueChange={setValue}
        nodes={[
          { id: "proj", label: "Projects", children: [{ id: "proj.read", label: "Read" }, { id: "proj.create", label: "Create" }, { id: "proj.delete", label: "Delete" }] },
          { id: "deploy", label: "Deployments", children: [{ id: "deploy.read", label: "Read" }, { id: "deploy.trigger", label: "Trigger" }, { id: "deploy.rollback", label: "Roll back" }] },
          { id: "billing", label: "Billing", children: [{ id: "billing.read", label: "View invoices" }, { id: "billing.edit", label: "Change plan" }] },
          { id: "audit", label: "Audit log" },
        ]}
      />
      <p className="text-xs text-muted-foreground">{value.length} permissions selected</p>
    </div>
  );
}
