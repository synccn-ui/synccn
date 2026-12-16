import { EvervaultCard } from "@/registry/ui/evervault-card";

export default function EvervaultCardDemo() {
  return (
    <div className="grid w-full max-w-xs gap-3">
      <EvervaultCard>secure</EvervaultCard>
      <p className="text-center text-[13px] text-muted-foreground">Hover the card</p>
    </div>
  );
}
