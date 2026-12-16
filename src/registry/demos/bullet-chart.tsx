import { BulletChart } from "@/registry/ui/bullet-chart";

export default function BulletChartDemo() {
  return (
    <div className="grid w-full max-w-xl gap-4 rounded-2xl border bg-card p-5">
      <BulletChart label="Revenue" sublabel="$k this quarter" value={268} target={250} ranges={[150, 225, 300]} format={(v) => `$${v}k`} />
      <BulletChart label="New customers" sublabel="count" value={1640} target={2000} ranges={[1200, 1800, 2400]} />
      <BulletChart label="Satisfaction" sublabel="of 5" value={4.4} target={4.5} ranges={[3.5, 4.25, 5]} format={(v) => v.toFixed(1)} />
      <BulletChart label="NPS" sublabel="score" value={47} target={40} ranges={[20, 40, 70]} />
      <p className="flex gap-4 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-[2px] bg-primary" /> Actual
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-[3px] rounded-full bg-foreground" /> Target
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-4 rounded-[2px] bg-foreground/15" /> Poor · OK · Good
        </span>
      </p>
    </div>
  );
}
