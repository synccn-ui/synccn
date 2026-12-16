import { ImageTrail } from "@/registry/ui/image-trail";

const tiles = [20, 60, 140, 200, 250, 290, 330, 100].map((h) => <span key={h} className="block size-full" style={{ background: `linear-gradient(150deg, oklch(0.8 0.12 ${h}), oklch(0.45 0.14 ${h + 60}))` }} />);

export default function ImageTrailDemo() {
  return (
    <ImageTrail items={tiles} className="h-80 w-full max-w-2xl rounded-2xl border bg-card">
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          <p className="text-3xl font-bold tracking-tight">Selected work</p>
          <p className="mt-1 text-sm text-muted-foreground">Move your mouse around this box</p>
        </div>
      </div>
    </ImageTrail>
  );
}
