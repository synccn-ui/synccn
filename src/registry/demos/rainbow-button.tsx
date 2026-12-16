import { ArrowRight } from "lucide-react";
import { RainbowButton } from "@/registry/ui/rainbow-button";

export default function RainbowButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <RainbowButton>
        Get started <ArrowRight className="size-4" />
      </RainbowButton>
      <RainbowButton variant="outline">View on GitHub</RainbowButton>
    </div>
  );
}
