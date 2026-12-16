import { Pause, SkipBack, SkipForward } from "lucide-react";
import { LiquidGlass } from "@/registry/ui/liquid-glass";

export default function LiquidGlassDemo() {
  return (
    <div className="relative grid h-80 w-full max-w-2xl place-items-center overflow-hidden rounded-2xl" style={{ background: "conic-gradient(from 210deg at 30% 40%, oklch(0.75 0.17 30), oklch(0.65 0.2 330), oklch(0.6 0.17 260), oklch(0.75 0.15 190), oklch(0.85 0.15 90), oklch(0.75 0.17 30))" }}>
      <div aria-hidden className="absolute inset-0 grid grid-cols-6 gap-6 p-6 opacity-80">
        {Array.from({ length: 18 }, (_, i) => (
          <span key={i} className="rounded-full bg-white/50" style={{ width: 10 + ((i * 7) % 4) * 6, height: 10 + ((i * 7) % 4) * 6 }} />
        ))}
      </div>
      <LiquidGlass className="flex w-72 items-center gap-4 p-4">
        <span className="size-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,oklch(0.8_0.12_60),oklch(0.5_0.18_330))] shadow-lg" />
        <span className="grid min-w-0 flex-1">
          <span className="truncate font-semibold [text-shadow:0_1px_2px_rgb(0_0_0/0.25)]">Night Drive</span>
          <span className="truncate text-sm text-white/80">Example playlist</span>
        </span>
      </LiquidGlass>
      <LiquidGlass className="absolute bottom-6 flex items-center gap-1 rounded-full p-1.5">
        {[SkipBack, Pause, SkipForward].map((I, i) => (
          <button key={i} type="button" aria-label={["Previous", "Pause", "Next"][i]} className="grid size-10 place-items-center rounded-full hover:bg-white/15">
            <I className="size-4 fill-current" />
          </button>
        ))}
      </LiquidGlass>
    </div>
  );
}
