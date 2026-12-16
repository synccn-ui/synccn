import { ComboChart } from "@/registry/ui/combo-chart";

const data = [
  { label: "Jan", newRevenue: 18400, expansion: 6200, conversion: 2.4 },
  { label: "Feb", newRevenue: 21100, expansion: 7100, conversion: 2.7 },
  { label: "Mar", newRevenue: 19800, expansion: 8400, conversion: 2.5 },
  { label: "Apr", newRevenue: 24600, expansion: 9000, conversion: 3.1 },
  { label: "May", newRevenue: 27300, expansion: 9800, conversion: 3.4 },
  { label: "Jun", newRevenue: 25900, expansion: 11200, conversion: 3.2 },
  { label: "Jul", newRevenue: 30200, expansion: 12100, conversion: 3.8 },
  { label: "Aug", newRevenue: 33800, expansion: 12900, conversion: 4.1 },
];

export default function ComboChartDemo() {
  return (
    <div className="w-full max-w-3xl">
      <ComboChart
        title="Monthly revenue and trial conversion"
        data={data}
        series={[
          { key: "newRevenue", name: "New revenue", type: "bar" },
          { key: "expansion", name: "Expansion", type: "bar" },
          { key: "conversion", name: "Trial conversion", type: "line", color: "oklch(0.75 0.15 70)" },
        ]}
        stacked
        smooth
        format={(v) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`)}
        formatRight={(v) => `${v.toFixed(1)}%`}
      />
    </div>
  );
}
