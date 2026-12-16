"use client";

import { useState } from "react";
import { Activity, DollarSign, Pencil, RotateCcw, ShoppingCart, Users } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { AreaChart, BarChart } from "@/registry/ui/charts";
import { DashboardGrid, type GridItem } from "@/registry/ui/dashboard-grid";
import { StatCard } from "@/registry/ui/stat-card";

const ROW = 72;
const GAP = 12;

const initial: GridItem[] = [
  { id: "revenue", title: "Revenue", x: 0, y: 0, w: 4, h: 2, minW: 3, minH: 2 },
  { id: "users", title: "Active users", x: 4, y: 0, w: 4, h: 2, minW: 3, minH: 2 },
  { id: "orders", title: "Orders", x: 8, y: 0, w: 4, h: 2, minW: 3, minH: 2 },
  { id: "traffic", title: "Traffic", x: 0, y: 2, w: 8, h: 4, minW: 4, minH: 3 },
  { id: "channels", title: "Sales by channel", x: 8, y: 2, w: 4, h: 4, minW: 3, minH: 3 },
];

const traffic = [32, 41, 38, 52, 47, 61, 58, 66, 63, 72, 70, 81].map((v, i) => ({
  label: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][i],
  value: v * 120,
}));
const channels = [
  { label: "Web", value: 4200 },
  { label: "iOS", value: 3100 },
  { label: "Android", value: 2600 },
  { label: "Retail", value: 1400 },
];

/** Inner chart height for a widget `h` rows tall, minus its title bar. */
const chartHeight = (h: number) => h * (ROW + GAP) - GAP - 52;

export default function DashboardGridDemo() {
  const [layout, setLayout] = useState(initial);
  const [editing, setEditing] = useState(false);

  const render = (it: GridItem) => {
    switch (it.id) {
      case "revenue":
        return <StatCard className="h-full rounded-none border-0" label="Revenue" value="$48,290" change={12.4} icon={DollarSign} trend={[12, 14, 13, 17, 16, 20, 22, 26]} />;
      case "users":
        return <StatCard className="h-full rounded-none border-0" label="Active users" value="3,912" change={-2.1} icon={Users} trend={[30, 28, 31, 29, 27, 28, 26, 25]} />;
      case "orders":
        return <StatCard className="h-full rounded-none border-0" label="Orders" value="1,284" change={6.8} icon={ShoppingCart} trend={[8, 9, 12, 10, 13, 15, 14, 17]} />;
      case "traffic":
        return (
          <div className="grid gap-2 p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <Activity className="size-4 text-muted-foreground" /> Traffic
            </p>
            <AreaChart data={traffic} height={chartHeight(it.h)} format={(v) => `${v.toLocaleString("en-US")} visits`} />
          </div>
        );
      default:
        return (
          <div className="grid gap-2 p-4">
            <p className="text-sm font-medium">Sales by channel</p>
            <BarChart data={channels} height={chartHeight(it.h)} format={(v) => `$${(v / 1000).toFixed(1)}k`} />
          </div>
        );
    }
  };

  return (
    <div className="grid w-full max-w-4xl gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold">Analytics</p>
          <p className="text-sm text-muted-foreground">
            {editing ? "Drag the handles to move widgets, drag a corner to resize." : "Last 12 months"}
          </p>
        </div>
        <div className="flex gap-2">
          {editing && (
            <Button variant="ghost" size="sm" onClick={() => setLayout(initial)}>
              <RotateCcw /> Reset
            </Button>
          )}
          <Button variant={editing ? "default" : "outline"} size="sm" onClick={() => setEditing((e) => !e)} aria-pressed={editing}>
            <Pencil /> {editing ? "Done" : "Edit layout"}
          </Button>
        </div>
      </div>
      <DashboardGrid
        layout={layout}
        onLayoutChange={setLayout}
        editable={editing}
        rowHeight={ROW}
        gap={GAP}
        breakpoints={{ 0: 1, 600: 12 }}
        renderItem={render}
      />
    </div>
  );
}
