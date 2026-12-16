import { Lens } from "@/registry/ui/lens";

// A generated picture with fine detail, so the example needs no image file.
const SRC = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f172a"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient></defs><rect width="800" height="500" fill="url(#s)"/>${Array.from({ length: 90 }, (_, i) => `<circle cx="${(i * 97) % 800}" cy="${(i * 53) % 260}" r="${(i % 3) * 0.6 + 0.6}" fill="white" opacity=".8"/>`).join("")}<circle cx="600" cy="120" r="46" fill="#e2e8f0"/><circle cx="585" cy="110" r="8" fill="#cbd5e1"/><circle cx="615" cy="135" r="5" fill="#cbd5e1"/><path d="M0 380 L120 300 L220 360 L340 260 L470 350 L600 280 L800 370 L800 500 L0 500Z" fill="#020617"/><text x="40" y="470" fill="#94a3b8" font-family="monospace" font-size="11">tiny detail: zoom in to read this line</text></svg>`)}`;

export default function LensDemo() {
  return (
    <div className="grid w-full max-w-xl gap-2">
      <Lens>
        <img src={SRC} alt="Night sky over mountains with a full moon" className="block w-full" draggable={false} />
      </Lens>
      <p className="text-center text-[13px] text-muted-foreground">Move over the picture (or drag on a phone)</p>
    </div>
  );
}
