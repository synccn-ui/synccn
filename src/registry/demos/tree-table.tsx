"use client";

import { useState } from "react";
import { Badge } from "@/registry/ui/badge";
import { TreeTable, type TreeTableColumn, type TreeTableRow } from "@/registry/ui/tree-table";

interface CostRow extends TreeTableRow {
  name: string;
  kind: "org" | "project" | "service";
  cost: number;
  lastMonth: number;
  children?: CostRow[];
}

const usd = (v: unknown) => `$${Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const svc = (id: string, name: string, cost: number, lastMonth: number): CostRow => ({ id, name, kind: "service", cost, lastMonth });

const data: CostRow[] = [
  {
    id: "acme",
    name: "Acme Inc.",
    kind: "org",
    cost: 0,
    lastMonth: 0,
    children: [
      {
        id: "acme-web",
        name: "web-app",
        kind: "project",
        cost: 0,
        lastMonth: 0,
        children: [svc("acme-web-compute", "Compute", 4820, 4410), svc("acme-web-db", "Postgres", 2190, 2190), svc("acme-web-cdn", "CDN", 640, 710)],
      },
      {
        id: "acme-data",
        name: "data-pipeline",
        kind: "project",
        cost: 0,
        lastMonth: 0,
        children: [svc("acme-data-warehouse", "Warehouse", 6310, 5120), svc("acme-data-storage", "Object storage", 980, 920)],
      },
    ],
  },
  {
    id: "globex",
    name: "Globex",
    kind: "org",
    cost: 0,
    lastMonth: 0,
    children: [
      {
        id: "globex-api",
        name: "public-api",
        kind: "project",
        cost: 0,
        lastMonth: 0,
        children: [svc("globex-api-fn", "Functions", 1240, 1380), svc("globex-api-queue", "Queues", 310, 290)],
      },
    ],
  },
  // Children of this org are fetched when it's opened.
  { id: "initech", name: "Initech", kind: "org", cost: 2870, lastMonth: 2650, hasChildren: true },
];

const columns: TreeTableColumn<CostRow>[] = [
  {
    key: "name",
    header: "Resource",
    sortable: true,
    cell: (r) => (
      <span className="inline-flex items-center gap-2">
        {r.name}
        {r.kind !== "service" && <Badge variant="secondary" className="px-1.5 py-0 text-[10px] capitalize">{r.kind}</Badge>}
      </span>
    ),
  },
  { key: "lastMonth", header: "Last month", align: "right", sortable: true, aggregate: "sum", format: usd, width: 120 },
  { key: "cost", header: "This month", align: "right", sortable: true, aggregate: "sum", format: usd, width: 120 },
  {
    key: "change",
    header: "Change",
    align: "right",
    width: 90,
    cell: (r) => {
      const sum = (row: CostRow, k: "cost" | "lastMonth"): number => (row.children?.length ? row.children.reduce((a, c) => a + sum(c, k), 0) : row[k]);
      const a = sum(r, "cost");
      const b = sum(r, "lastMonth");
      const pct = b ? ((a - b) / b) * 100 : 0;
      return <span className={pct > 5 ? "text-destructive" : pct < 0 ? "text-success" : undefined}>{`${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`}</span>;
    },
  },
];

const loadChildren = (row: CostRow) =>
  new Promise<CostRow[]>((resolve) =>
    setTimeout(() => resolve([svc(`${row.id}-k8s`, "Kubernetes", 2110, 1900), svc(`${row.id}-logs`, "Logging", 760, 750)]), 900)
  );

export default function TreeTableDemo() {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <div className="grid w-full max-w-3xl gap-2">
      <TreeTable
        aria-label="Cloud cost by organisation"
        columns={columns}
        data={data}
        loadChildren={loadChildren}
        defaultExpanded={["acme", "acme-web"]}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        maxHeight={360}
      />
      <p className="text-center text-[13px] text-muted-foreground" aria-live="polite">
        {selected.length ? `${selected.length} services selected` : "Open Initech to load its services"}
      </p>
    </div>
  );
}
