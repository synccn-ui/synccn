import { MagnetLines } from "@/registry/ui/magnet-lines";

export default function MagnetLinesDemo() {
  return (
    <div className="grid justify-items-center gap-3">
      <MagnetLines className="max-w-72 rounded-2xl border bg-card p-4 text-foreground/80" />
      <p className="text-[13px] text-muted-foreground">Move your pointer over the grid</p>
    </div>
  );
}
