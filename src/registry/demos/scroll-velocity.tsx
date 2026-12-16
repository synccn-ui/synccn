import { ScrollVelocity } from "@/registry/ui/scroll-velocity";

const Row = ({ words }: { words: string[] }) => (
  <>
    {words.map((w) => (
      <span key={w} className="flex items-center gap-6 pr-6 text-4xl font-semibold tracking-tight sm:text-5xl">
        {w} <span className="text-primary">✦</span>
      </span>
    ))}
  </>
);

export default function ScrollVelocityDemo() {
  return (
    <div className="h-80 w-full max-w-3xl overflow-y-auto rounded-xl border bg-card">
      <div className="grid gap-4 py-24">
        <ScrollVelocity baseVelocity={50}>
          <Row words={["Accessible", "Typed", "Themeable", "Yours"]} />
        </ScrollVelocity>
        <ScrollVelocity baseVelocity={-50}>
          <Row words={["Copy", "Paste", "Ship", "Repeat"]} />
        </ScrollVelocity>
        <p className="pt-24 text-center text-sm text-muted-foreground">Scroll this box to speed the rows up</p>
        <div className="h-40" />
      </div>
    </div>
  );
}
