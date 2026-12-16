import { SankeyChart } from "@/registry/ui/sankey-chart";

export default function SankeyChartDemo() {
  return (
    <SankeyChart
      className="max-w-3xl"
      title="Signup funnel, last 30 days"
      nodes={[
        { id: "visits", name: "Visits" },
        { id: "organic", name: "Organic", color: "oklch(0.7 0.15 230)" },
        { id: "paid", name: "Paid ads", color: "oklch(0.75 0.15 70)" },
        { id: "signup", name: "Signed up", color: "var(--primary)" },
        { id: "bounced", name: "Bounced", color: "var(--muted-foreground)" },
        { id: "trial", name: "Trial", color: "oklch(0.72 0.16 155)" },
        { id: "inactive", name: "Never activated", color: "var(--muted-foreground)" },
        { id: "pro", name: "Paid", color: "oklch(0.72 0.16 155)" },
        { id: "churned", name: "Churned", color: "oklch(0.66 0.2 15)" },
      ]}
      links={[
        { source: "organic", target: "visits", value: 31200 },
        { source: "paid", target: "visits", value: 12800 },
        { source: "visits", target: "signup", value: 5400 },
        { source: "visits", target: "bounced", value: 38600 },
        { source: "signup", target: "trial", value: 3900 },
        { source: "signup", target: "inactive", value: 1500 },
        { source: "trial", target: "pro", value: 1150 },
        { source: "trial", target: "churned", value: 2750 },
      ]}
    />
  );
}
