import { TextHoverEffect } from "@/registry/ui/text-hover-effect";

export default function TextHoverEffectDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-2">
      <TextHoverEffect text="synccn" />
      <p className="text-center text-[13px] text-muted-foreground">Move your pointer over the letters</p>
    </div>
  );
}
