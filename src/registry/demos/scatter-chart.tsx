import { ScatterChart } from "@/registry/ui/scatter-chart";

// Price vs. conversion for each pricing experiment; bubble size is traffic.
const plans = (base: number, slope: number, names: string[]) =>
  names.map((label, i) => {
    const price = base + i * 7 + ((i * 13) % 5);
    return { label, x: price, y: Math.max(0.4, +(slope - price * 0.045 + ((i * 7) % 4) * 0.35).toFixed(1)), size: 800 + ((i * 937) % 4000) };
  });

export default function ScatterChartDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-3">
      <p className="font-semibold">Price vs. conversion</p>
      <ScatterChart
        xLabel="Price"
        yLabel="Conversion"
        formatX={(v) => `$${v}`}
        formatY={(v) => `${v}%`}
        series={[
          { name: "Monthly", points: plans(9, 6.2, ["Starter A", "Starter B", "Team A", "Team B", "Pro A", "Pro B", "Business"]) },
          { name: "Yearly", points: plans(12, 7.4, ["Starter", "Team", "Pro A", "Pro B", "Scale", "Enterprise"]) },
        ]}
      />
    </div>
  );
}
