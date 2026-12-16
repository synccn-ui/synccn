import { Treemap } from "@/registry/ui/treemap";

const spend = [
  { label: "Compute", value: 18420 },
  { label: "Database", value: 9150 },
  { label: "Storage", value: 5230 },
  { label: "Bandwidth", value: 4310 },
  { label: "CDN", value: 2680 },
  { label: "Logs", value: 1520 },
  { label: "Queues", value: 940 },
  { label: "DNS", value: 310 },
  { label: "Email", value: 220 },
];

export default function TreemapDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-3">
      <div className="flex items-baseline justify-between">
        <p className="font-semibold">Cloud spend by service</p>
        <p className="text-sm text-muted-foreground">Last 30 days</p>
      </div>
      <Treemap data={spend} format={(v) => `$${v.toLocaleString("en-US")}`} />
    </div>
  );
}
