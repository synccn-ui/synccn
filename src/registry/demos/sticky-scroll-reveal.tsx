import { StickyScrollReveal } from "@/registry/ui/sticky-scroll-reveal";

const panel = (hue: number, label: string) => (
  <div className="grid size-full min-h-48 place-items-center text-2xl font-semibold text-white" style={{ background: `linear-gradient(140deg, oklch(0.7 0.14 ${hue}), oklch(0.4 0.12 ${hue + 50}))` }}>
    {label}
  </div>
);

export default function StickyScrollRevealDemo() {
  return (
    <div className="h-[28rem] w-full max-w-3xl overflow-y-auto rounded-xl border bg-background px-6">
      <StickyScrollReveal
        items={[
          { title: "Copy it in", description: "Every component is a file in your project. No package to keep up with, nothing hidden.", visual: panel(250, "Your code") },
          { title: "Make it yours", description: "Change the markup, the styles or the behaviour. It's your file now.", visual: panel(160, "Your rules") },
          { title: "Theme everything", description: "One theme file controls colour, radius and depth across every component.", visual: panel(30, "Your brand") },
          { title: "Stay current", description: "Pull upstream fixes when you want them, merged with your edits.", visual: panel(310, "Your pace") },
        ]}
      />
    </div>
  );
}
