import { NeonCard } from "@/registry/ui/neon-card";

export default function NeonCardDemo() {
  return (
    <NeonCard className="w-full max-w-sm">
      <div className="grid gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">New</p>
        <p className="text-2xl font-semibold tracking-tight">Neon card</p>
        <p className="text-sm text-muted-foreground">A glowing two-colour border for the one thing on the page you want people to notice.</p>
      </div>
    </NeonCard>
  );
}
