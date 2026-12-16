import { MorphingText } from "@/registry/ui/morphing-text";

export default function MorphingTextDemo() {
  return (
    <div className="grid w-full max-w-xl gap-3 text-center">
      <p className="text-sm text-muted-foreground">Components that are</p>
      <MorphingText className="text-4xl sm:text-6xl" texts={["Accessible", "Animated", "Yours", "Typed", "Themeable"]} />
    </div>
  );
}
