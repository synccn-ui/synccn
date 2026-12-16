import { DirectionAwareHover } from "@/registry/ui/direction-aware-hover";

const items = [
  { title: "Northern lights", meta: "Tromsø · from $1,240", hue: 160 },
  { title: "Desert dunes", meta: "Wadi Rum · from $890", hue: 50 },
  { title: "Glacier lagoon", meta: "Jökulsárlón · from $1,060", hue: 220 },
];

export default function DirectionAwareHoverDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-3">
      {items.map((it) => (
        <DirectionAwareHover
          key={it.title}
          media={<div className="size-full" style={{ background: `radial-gradient(circle at 30% 20%, oklch(0.8 0.12 ${it.hue}), oklch(0.35 0.1 ${it.hue + 40}))` }} />}
        >
          <div className="grid gap-0.5">
            <p className="font-semibold">{it.title}</p>
            <p className="text-xs text-white/75">{it.meta}</p>
          </div>
        </DirectionAwareHover>
      ))}
    </div>
  );
}
