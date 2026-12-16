import { Coverflow } from "@/registry/ui/coverflow";

const NAMES = ["Dashboard", "Pricing", "Sign in", "Settings", "Landing", "Mail", "Files", "Status"];

export default function CoverflowDemo() {
  return (
    <Coverflow
      className="max-w-3xl"
      size={180}
      items={NAMES.map((n, i) => ({
        id: n,
        label: `${n} template`,
        content: (
          <span className="grid size-full content-between p-4 text-left text-white" style={{ background: `linear-gradient(150deg, oklch(0.72 0.13 ${i * 45}), oklch(0.38 0.12 ${i * 45 + 60}))` }}>
            <span className="text-[11px] uppercase tracking-widest opacity-70">Template</span>
            <span className="text-xl font-semibold">{n}</span>
          </span>
        ),
      }))}
    />
  );
}
