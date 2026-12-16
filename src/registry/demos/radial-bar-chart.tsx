import { RadialBarChart } from "@/registry/ui/radial-bar-chart";

export default function RadialBarChartDemo() {
  return (
    <RadialBarChart
      max={100}
      format={(v) => `${v}%`}
      center={
        <span className="grid leading-tight">
          <span className="text-2xl font-semibold">Q4</span>
          <span className="text-xs text-muted-foreground">goals</span>
        </span>
      }
      data={[
        { label: "Revenue", value: 86 },
        { label: "New users", value: 72 },
        { label: "Retention", value: 91 },
        { label: "NPS", value: 58 },
      ]}
    />
  );
}
