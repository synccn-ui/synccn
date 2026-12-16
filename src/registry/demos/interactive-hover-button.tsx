import { InteractiveHoverButton } from "@/registry/ui/interactive-hover-button";

export default function InteractiveHoverButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <InteractiveHoverButton>Get started</InteractiveHoverButton>
      <InteractiveHoverButton>Browse blocks</InteractiveHoverButton>
    </div>
  );
}
