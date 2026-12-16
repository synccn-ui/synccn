import { Sparkles } from "lucide-react";
import { MovingBorder } from "@/registry/ui/moving-border";

export default function MovingBorderDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <MovingBorder>
        <Sparkles className="size-4" /> Try the AI assistant
      </MovingBorder>
      <MovingBorder duration={5} color="oklch(0.72 0.18 330)">
        Book a demo
      </MovingBorder>
    </div>
  );
}
