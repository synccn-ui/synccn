import { FocusCards } from "@/registry/ui/focus-cards";

const art = (h: number) => <div className="size-full" style={{ background: `linear-gradient(160deg, oklch(0.78 0.12 ${h}), oklch(0.32 0.09 ${h + 50}))` }} />;

export default function FocusCardsDemo() {
  return (
    <FocusCards
      className="max-w-2xl"
      cards={[
        { title: "Forest walk", media: art(150) },
        { title: "Harbour at dusk", media: art(250) },
        { title: "Canyon light", media: art(40) },
      ]}
    />
  );
}
