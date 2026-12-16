"use client";

import { useState } from "react";
import { DataGrid, type DataGridColumn } from "@/registry/ui/data-grid";

interface Plan extends Record<string, unknown> {
  account: string;
  plan: string;
  seats: number;
  mrr: number;
  usage: number;
  owner: string;
}

const columns: DataGridColumn<Plan>[] = [
  { key: "account", header: "Account", width: 160, editable: false },
  { key: "plan", header: "Plan", width: 110, type: "select", options: ["Free", "Pro", "Team", "Enterprise"] },
  { key: "seats", header: "Seats", width: 80, type: "number" },
  { key: "mrr", header: "MRR", width: 110, type: "number", format: (v) => `$${Number(v ?? 0).toLocaleString("en-US")}` },
  { key: "usage", header: "Credits", width: 110, type: "number" },
  { key: "owner", header: "Owner", width: 180 },
];

const initial: Plan[] = [
  { account: "Northwind", plan: "Enterprise", seats: 240, mrr: 18400, usage: 912000, owner: "dana@northwind.io" },
  { account: "Acme Corp", plan: "Team", seats: 48, mrr: 3360, usage: 141500, owner: "sam@acme.com" },
  { account: "Globex", plan: "Pro", seats: 12, mrr: 348, usage: 28400, owner: "lee@globex.dev" },
  { account: "Initech", plan: "Team", seats: 36, mrr: 2520, usage: 96300, owner: "pat@initech.co" },
  { account: "Soylent", plan: "Pro", seats: 9, mrr: 261, usage: 17800, owner: "kim@soylent.ai" },
  { account: "Umbrella", plan: "Enterprise", seats: 310, mrr: 24800, usage: 1203000, owner: "rhea@umbrella.sh" },
  { account: "Hooli", plan: "Free", seats: 3, mrr: 0, usage: 2100, owner: "max@hooli.xyz" },
  { account: "Vehement", plan: "Team", seats: 22, mrr: 1540, usage: 58900, owner: "ivy@vehement.app" },
];

export default function DataGridDemo() {
  const [rows, setRows] = useState(initial);
  return (
    <div className="grid w-full max-w-3xl gap-2">
      <DataGrid columns={columns} rows={rows} onRowsChange={setRows} freezeFirstColumn height={320} aria-label="Accounts" />
      <p className="text-xs text-muted-foreground">
        Click a cell, then use the arrow keys. Type to edit, Shift+arrows to select a range, and ⌘/Ctrl+C and ⌘/Ctrl+V to copy and paste from a spreadsheet.
      </p>
    </div>
  );
}
