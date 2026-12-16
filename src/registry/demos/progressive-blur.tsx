import { ProgressiveBlur } from "@/registry/ui/progressive-blur";

export default function ProgressiveBlurDemo() {
  return (
    <div className="relative h-80 w-full max-w-sm overflow-hidden rounded-2xl border bg-card">
      <ul className="h-full divide-y overflow-y-auto pb-24">
        {Array.from({ length: 16 }, (_, i) => (
          <li key={i} className="flex items-center gap-3 px-4 py-3">
            <span className="size-9 rounded-lg" style={{ background: `oklch(0.72 0.13 ${(i * 47) % 360})` }} aria-hidden />
            <span className="grid">
              <span className="text-sm font-medium">Track {String(i + 1).padStart(2, "0")}</span>
              <span className="text-xs text-muted-foreground">{2 + (i % 4)}:{String((i * 17) % 60).padStart(2, "0")}</span>
            </span>
          </li>
        ))}
      </ul>
      <ProgressiveBlur side="bottom" size="40%" />
    </div>
  );
}
