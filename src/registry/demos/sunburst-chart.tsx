import { SunburstChart } from "@/registry/ui/sunburst-chart";

const spend = {
  name: "Cloud spend",
  children: [
    {
      name: "Compute",
      children: [
        { name: "GPU inference", value: 18400 },
        { name: "API servers", value: 6200 },
        { name: "Workers", children: [{ name: "Queues", value: 1900 }, { name: "Cron", value: 640 }] },
      ],
    },
    {
      name: "Storage",
      children: [
        { name: "Object store", value: 4100 },
        { name: "Postgres", children: [{ name: "Primary", value: 2800 }, { name: "Replicas", value: 1700 }] },
        { name: "Backups", value: 900 },
      ],
    },
    { name: "Network", children: [{ name: "CDN", value: 3100 }, { name: "Egress", value: 2300 }] },
    { name: "Observability", children: [{ name: "Logs", value: 1600 }, { name: "Traces", value: 1100 }, { name: "Metrics", value: 700 }] },
  ],
};

export default function SunburstChartDemo() {
  return <SunburstChart data={spend} title="Monthly cloud spend" format={(v) => `$${v.toLocaleString("en-US")}`} />;
}
