"use client";

import { useState } from "react";
import { Badge } from "@/registry/ui/badge";
import { Button } from "@/registry/ui/button";
import { DetailPanel, type DetailItem } from "@/registry/ui/detail-panel";

export default function DetailPanelDemo() {
  const [note, setNote] = useState("Migrated from legacy billing in March");

  const items: DetailItem[] = [
    { id: "id", label: "Customer ID", value: "cus_9FQ2mK4xLpZ", copyable: true, mono: true },
    { id: "email", label: "Email", value: "ops@northwind.io", copyable: true },
    { id: "plan", label: "Plan", value: <Badge variant="soft">Scale · annual</Badge>, hint: "Renews on 1 Feb 2027" },
    { id: "mrr", label: "MRR", value: "$4,180", hint: "Normalised monthly recurring revenue" },
    { id: "seats", label: "Seats", value: "42 of 50" },
    { id: "created", label: "Created", value: "12 Mar 2024" },
    { id: "stripe", label: "Stripe ID", value: "acct_1PqR8xDgT7Vb2Ns", copyable: true, mono: true },
    { id: "owner", label: "Account owner", value: "" },
    { id: "note", label: "Internal note", value: note, editable: true, span: 2 },
  ];

  return (
    <div className="grid w-full max-w-2xl gap-6">
      <DetailPanel
        title="Northwind Logistics"
        description="Customer record"
        actions={<Button size="sm" variant="outline">Edit</Button>}
        items={items}
        layout="grid"
        columns={2}
        onEdit={(_item, value) => setNote(value)}
      />
      <DetailPanel title="Same record, inline layout" items={items.slice(0, 6)} layout="inline" />
    </div>
  );
}
