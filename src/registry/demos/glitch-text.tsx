import { GlitchText } from "@/registry/ui/glitch-text";

export default function GlitchTextDemo() {
  return (
    <div className="grid justify-items-center gap-6 text-center">
      <GlitchText as="h2" className="text-5xl font-black tracking-tight sm:text-6xl">
        SYSTEM ERROR
      </GlitchText>
      <p className="text-sm text-muted-foreground">
        404: page not found. <GlitchText trigger="hover" className="font-semibold text-foreground">Hover me</GlitchText>
      </p>
    </div>
  );
}
