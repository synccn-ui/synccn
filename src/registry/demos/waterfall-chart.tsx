import { WaterfallChart } from "@/registry/ui/waterfall-chart";

export default function WaterfallChartDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-3">
      <p className="font-semibold">Monthly recurring revenue, October → November</p>
      <WaterfallChart
        format={(v) => `$${(v / 1000).toFixed(1)}k`}
        steps={[
          { label: "October", value: 48200, total: true },
          { label: "New", value: 6400 },
          { label: "Expansion", value: 2900 },
          { label: "Contraction", value: -1100 },
          { label: "Churn", value: -2300 },
          { label: "November", value: 0, total: true },
        ]}
      />
    </div>
  );
}
