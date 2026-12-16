import { BackgroundBoxes } from "@/registry/ui/background-boxes";

export default function BackgroundBoxesDemo() {
  return (
    <BackgroundBoxes className="grid h-80 w-full max-w-3xl place-items-center rounded-2xl border bg-background text-foreground">
      <div className="px-6 text-center">
        <p className="text-4xl font-bold tracking-tight">Play with the grid</p>
        <p className="mt-2 text-sm text-muted-foreground">Move your pointer across the boxes</p>
      </div>
    </BackgroundBoxes>
  );
}
