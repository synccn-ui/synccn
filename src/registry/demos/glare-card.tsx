import { Sparkles } from "lucide-react";
import { GlareCard } from "@/registry/ui/glare-card";

export default function GlareCardDemo() {
  return (
    <GlareCard className="w-64 bg-[linear-gradient(160deg,oklch(0.3_0.05_265),oklch(0.16_0.02_265))] text-white">
      <div className="grid aspect-[3/4] content-between p-5">
        <div className="flex items-center justify-between text-xs text-white/60">
          <span>synccn</span>
          <span>No. 0042</span>
        </div>
        <div className="grid gap-1">
          <Sparkles className="size-7 text-amber-300" />
          <p className="text-2xl font-semibold tracking-tight">Early supporter</p>
          <p className="text-sm text-white/60">Member since 2026</p>
        </div>
        <p className="text-xs text-white/50">Move your pointer over the card</p>
      </div>
    </GlareCard>
  );
}
