import { FlickeringGrid } from "@/registry/ui/flickering-grid";

export default function FlickeringGridDemo() {
  return (
    <FlickeringGrid className="grid h-72 w-full max-w-2xl place-items-center rounded-2xl border bg-card text-primary [mask-image:radial-gradient(ellipse_at_center,white_40%,transparent_85%)]" flickerChance={1.5} maxOpacity={0.35}>
      <p className="text-3xl font-semibold tracking-tight text-foreground">Quietly alive</p>
    </FlickeringGrid>
  );
}
