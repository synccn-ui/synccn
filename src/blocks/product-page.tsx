"use client";

import { useState } from "react";
import { Check, Heart, Minus, Package, Plus, RotateCcw, ShoppingBag, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Accordion } from "@/registry/ui/accordion";
import { Badge } from "@/registry/ui/badge";
import { Breadcrumb } from "@/registry/ui/breadcrumb";
import { Button } from "@/registry/ui/button";
import { ImageZoom } from "@/registry/ui/image-zoom";
import { toast } from "@/registry/ui/toast";

const COLORS = [
  { id: "ink", name: "Ink", hue: 265, l: 0.3 },
  { id: "sand", name: "Sand", hue: 75, l: 0.78 },
  { id: "moss", name: "Moss", hue: 140, l: 0.5 },
  { id: "rust", name: "Rust", hue: 35, l: 0.55 },
];
const SIZES = [
  { id: "XS", stock: 4 },
  { id: "S", stock: 12 },
  { id: "M", stock: 0 },
  { id: "L", stock: 7 },
  { id: "XL", stock: 2 },
];
const VIEWS = ["Front", "Back", "Detail", "Fit"];

// Product shots drawn as SVG so the example has no image files.
const shot = (hue: number, l: number, view: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="oklch(0.95 0.01 ${hue})"/><g transform="translate(${view === 2 ? -180 : 0} ${view === 2 ? -120 : 0}) scale(${view === 2 ? 1.45 : 1})"><path d="M250 230 L330 180 Q400 230 470 180 L550 230 L660 330 L600 420 L560 390 L560 800 L240 800 L240 390 L200 420 L140 330 Z" fill="oklch(${l} 0.06 ${hue})"/>${view === 1 ? "" : `<path d="M330 180 Q400 260 470 180" fill="none" stroke="oklch(${Math.max(0.15, l - 0.15)} 0.06 ${hue})" stroke-width="10"/><rect x="345" y="420" width="110" height="18" rx="9" fill="oklch(${l > 0.6 ? 0.3 : 0.92} 0.02 ${hue})" opacity="0.8"/>`}<path d="M300 640 L500 640" stroke="oklch(${Math.max(0.15, l - 0.1)} 0.06 ${hue})" stroke-width="6" opacity="0.5"/></g>${view === 3 ? `<rect x="560" y="60" width="200" height="60" rx="30" fill="white"/><text x="660" y="98" font-family="system-ui" font-size="26" text-anchor="middle" fill="#333">Relaxed fit</text>` : ""}</svg>`)}`;

/** A product page: zoomable gallery, colour and size pickers with stock, quantity, add to bag, delivery info and details. */
export default function ProductPageBlock() {
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState<string | null>(null);
  const [view, setView] = useState(0);
  const [qty, setQty] = useState(1);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  const stock = SIZES.find((s) => s.id === size)?.stock ?? 0;

  return (
    <div className="w-full rounded-2xl border bg-background p-5 text-foreground sm:p-8">
      <Breadcrumb items={[{ label: "Shop", href: "#" }, { label: "Apparel", href: "#" }, { label: "synccn tee" }]} />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
        <div className="grid min-w-0 gap-3 sm:grid-cols-[4.5rem_1fr]">
          <div className="order-2 flex gap-2 sm:order-1 sm:flex-col" role="tablist" aria-label="Product images">
            {VIEWS.map((v, i) => (
              <button key={v} type="button" role="tab" aria-selected={view === i} aria-label={v} onClick={() => setView(i)} className={cn("aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors sm:w-full", view === i ? "border-primary" : "border-transparent opacity-70 hover:opacity-100")}>
                <img src={shot(color.hue, color.l, i)} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
          <div className="order-1 overflow-hidden rounded-2xl sm:order-2">
            <ImageZoom key={`${color.id}-${view}`} src={shot(color.hue, color.l, view)} alt={`synccn tee in ${color.name}, ${VIEWS[view].toLowerCase()} view`} width={800} height={1000} className="aspect-[4/5] w-full rounded-2xl object-cover" />
          </div>
        </div>

        <div className="grid min-w-0 content-start gap-6">
          <div className="grid gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="soft">New</Badge>
              <Badge variant="outline">Example product</Badge>
            </div>
            <h2 className="text-3xl font-semibold tracking-tight">synccn tee</h2>
            <p className="text-2xl font-medium tabular-nums">$38</p>
            <p className="text-sm leading-relaxed text-muted-foreground">Heavyweight cotton with a relaxed fit, dropped shoulders and a small embroidered mark on the chest. Made to be worn while shipping things.</p>
          </div>

          <fieldset className="grid min-w-0 gap-2.5">
            <legend className="mb-2.5 text-sm">
              Colour: <span className="font-medium">{color.name}</span>
            </legend>
            <div className="flex gap-2.5">
              {COLORS.map((c) => (
                <button key={c.id} type="button" aria-label={c.name} aria-pressed={color.id === c.id} onClick={() => setColor(c)} className={cn("size-9 rounded-full ring-offset-2 ring-offset-background transition-shadow", color.id === c.id ? "ring-2 ring-primary" : "ring-1 ring-border hover:ring-foreground/40")} style={{ background: `oklch(${c.l} 0.06 ${c.hue})` }} />
              ))}
            </div>
          </fieldset>

          <fieldset className="grid min-w-0 gap-2.5">
            <legend className="mb-2.5 flex w-full justify-between text-sm">
              <span>
                Size{size && <>: <span className="font-medium">{size}</span></>}
              </span>
            </legend>
            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Size">
              {SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={size === s.id}
                  disabled={!s.stock}
                  onClick={() => (setSize(s.id), setError(false), setQty(1))}
                  className={cn("relative h-11 rounded-lg border text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:text-muted-foreground/50", size === s.id ? "border-primary bg-primary text-primary-foreground" : "enabled:hover:border-foreground/40", error && !size && "border-destructive")}
                >
                  {s.id}
                  {!s.stock && <span aria-hidden className="absolute inset-x-2 top-1/2 h-px -rotate-[20deg] bg-muted-foreground/40" />}
                  {!s.stock && <span className="sr-only"> (sold out)</span>}
                </button>
              ))}
            </div>
            <p className={cn("text-xs", error ? "text-destructive" : stock && stock <= 4 ? "text-amber-600 dark:text-warning" : "text-muted-foreground")} aria-live="polite">
              {error ? "Choose a size first" : size ? (stock <= 4 ? `Only ${stock} left in ${size}` : "In stock, ships tomorrow") : "M is sold out in every colour"}
            </p>
          </fieldset>

          <div className="flex gap-2">
            <div className="flex h-11 items-center rounded-lg border">
              <button type="button" aria-label="Fewer" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)} className="grid size-11 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-40">
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center text-sm tabular-nums" aria-live="polite" aria-label={`Quantity ${qty}`}>
                {qty}
              </span>
              <button type="button" aria-label="More" disabled={!!size && qty >= stock} onClick={() => setQty((q) => q + 1)} className="grid size-11 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-40">
                <Plus className="size-4" />
              </button>
            </div>
            <Button
              className="h-11 min-w-0 flex-1"
              onClick={() => {
                if (!size) return setError(true);
                toast.success("Added to bag", { description: `${qty} × synccn tee, ${color.name}, ${size}. Example store, nothing is charged.` });
              }}
            >
              <ShoppingBag /> Add to bag
            </Button>
            <Button variant="outline" size="icon" className="size-11" aria-label={saved ? "Remove from saved" : "Save for later"} aria-pressed={saved} onClick={() => setSaved((s) => !s)}>
              <Heart className={cn(saved && "fill-destructive text-destructive")} />
            </Button>
          </div>

          <ul className="grid gap-2.5 rounded-xl border bg-muted/30 p-4 text-sm">
            {[
              [Truck, "Free delivery over $100"],
              [RotateCcw, "Free returns within 30 days"],
              [Package, "Plastic-free packaging"],
            ].map(([Icon, text]) => {
              const I = Icon as typeof Truck;
              return (
                <li key={text as string} className="flex items-center gap-2.5">
                  <I className="size-4 text-muted-foreground" />
                  {text as string}
                </li>
              );
            })}
          </ul>

          <Accordion
            items={[
              { value: "details", title: "Details", content: <ul className="grid gap-1.5">{["240 gsm organic cotton", "Relaxed fit, true to size", "Embroidered chest mark", "Ribbed collar"].map((d) => <li key={d} className="flex items-center gap-2"><Check className="size-3.5 text-success" />{d}</li>)}</ul> },
              { value: "care", title: "Care", content: "Machine wash cold, inside out. Tumble dry low or hang to dry. Don't iron the embroidery." },
              { value: "size", title: "Size guide", content: "Model is 183 cm and wears size M. Between sizes? Take the smaller one for a closer fit." },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
