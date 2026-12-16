import { ImageZoom } from "@/registry/ui/image-zoom";

const art = (h: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="oklch(0.78 0.12 ${h})"/><stop offset="1" stop-color="oklch(0.35 0.13 ${h + 70})"/></linearGradient></defs><rect width="1200" height="800" fill="url(#g)"/><circle cx="880" cy="250" r="120" fill="white" opacity=".85"/><path d="M0 620 L300 420 L520 560 L760 360 L1200 640 V800 H0Z" fill="black" opacity=".35"/></svg>`)}`;

export default function ImageZoomDemo() {
  return (
    <div className="grid w-full max-w-xl gap-3">
      <p className="text-sm leading-relaxed text-muted-foreground">Screenshots in posts and docs are often too small to read. Click one to see it full size.</p>
      <div className="grid grid-cols-2 gap-3">
        <ImageZoom src={art(230)} alt="Mountains at dusk, blue" width={1200} height={800} className="aspect-[3/2] w-full rounded-xl object-cover" />
        <ImageZoom src={art(30)} alt="Mountains at dusk, orange" width={1200} height={800} className="aspect-[3/2] w-full rounded-xl object-cover" />
      </div>
    </div>
  );
}
