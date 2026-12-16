import { Marquee3D } from "@/registry/ui/marquee-3d";

const tile = (h: number, i: number) => (
  <div key={i} className="grid aspect-[4/3] grid-rows-[auto_1fr] gap-1.5 bg-card p-2">
    <div className="flex gap-1">
      {[0, 1, 2].map((d) => (
        <span key={d} className="size-1.5 rounded-full bg-foreground/15" />
      ))}
    </div>
    <div className="rounded-md" style={{ background: `linear-gradient(135deg, oklch(0.78 0.12 ${h}), oklch(0.5 0.13 ${h + 60}))` }} />
  </div>
);

export default function Marquee3DDemo() {
  return (
    <Marquee3D className="h-96 w-full max-w-3xl rounded-2xl border bg-background">
      {Array.from({ length: 16 }, (_, i) => tile((i * 47) % 360, i))}
    </Marquee3D>
  );
}
