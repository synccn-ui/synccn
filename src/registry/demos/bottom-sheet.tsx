"use client";

import { useRef, useState } from "react";
import { Coffee, MapPin, Star, Trees, UtensilsCrossed, Wine } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { BottomSheet } from "@/registry/ui/bottom-sheet";

const PLACES = [
  { name: "Ritual Coffee", kind: "Café", icon: Coffee, distance: "120 m", rating: 4.7, open: "Open until 6 pm" },
  { name: "Dolores Park", kind: "Park", icon: Trees, distance: "350 m", rating: 4.8, open: "Open 24 hours" },
  { name: "Tartine Bakery", kind: "Bakery", icon: UtensilsCrossed, distance: "400 m", rating: 4.6, open: "Open until 5 pm" },
  { name: "Lazy Bear", kind: "Restaurant", icon: UtensilsCrossed, distance: "650 m", rating: 4.9, open: "Opens at 5:30 pm" },
  { name: "Trick Dog", kind: "Bar", icon: Wine, distance: "800 m", rating: 4.5, open: "Opens at 3 pm" },
  { name: "Four Barrel", kind: "Café", icon: Coffee, distance: "900 m", rating: 4.4, open: "Open until 7 pm" },
  { name: "Mission Library", kind: "Library", icon: MapPin, distance: "1.1 km", rating: 4.3, open: "Open until 8 pm" },
  { name: "Foreign Cinema", kind: "Restaurant", icon: UtensilsCrossed, distance: "1.2 km", rating: 4.6, open: "Opens at 5 pm" },
];

const PINS = [
  [22, 30],
  [58, 24],
  [40, 52],
  [72, 60],
  [30, 72],
];

export default function BottomSheetDemo() {
  const [open, setOpen] = useState(false);
  const [snap, setSnap] = useState(1);
  const page = useRef<HTMLDivElement>(null);
  return (
    <div ref={page} className="relative h-80 w-full max-w-md overflow-hidden rounded-2xl border bg-muted">
      {/* Map-like placeholder */}
      <div aria-hidden className="absolute inset-0 [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:28px_28px]" />
      <div aria-hidden className="absolute left-[-10%] top-[44%] h-5 w-[120%] -rotate-6 bg-background/80" />
      <div aria-hidden className="absolute left-[46%] top-[-10%] h-[120%] w-4 rotate-12 bg-background/80" />
      <div aria-hidden className="absolute bottom-6 right-6 size-24 rounded-[40%] bg-success/20" />
      {PINS.map(([x, y], i) => (
        <MapPin key={i} aria-hidden className="absolute size-6 -translate-x-1/2 -translate-y-full fill-primary/20 text-primary" style={{ left: `${x}%`, top: `${y}%` }} />
      ))}
      <div className="absolute inset-x-0 bottom-4 grid place-items-center">
        <Button onClick={() => (setSnap(1), setOpen(true))}>Nearby places</Button>
      </div>

      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        snap={snap}
        onSnapChange={setSnap}
        snapPoints={[0.22, 0.5, 0.9]}
        modal={false}
        backgroundRef={page}
        title="Nearby places"
        description={`${PLACES.length} places within 1.5 km`}
      >
        <ul className="grid gap-1">
          {PLACES.map((p) => (
            <li key={p.name}>
              <button type="button" className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
                  <p.icon className="size-5" />
                </span>
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-sm font-medium">{p.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {p.kind} · {p.open}
                  </span>
                </span>
                <span className="grid shrink-0 justify-items-end text-xs tabular-nums">
                  <span className="flex items-center gap-1">
                    <Star className="size-3 fill-warning text-warning" />
                    {p.rating}
                  </span>
                  <span className="text-muted-foreground">{p.distance}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </div>
  );
}
