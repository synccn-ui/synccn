import { WaveText } from "@/registry/ui/wave-text";

export default function WaveTextDemo() {
  return (
    <div className="grid justify-items-center gap-6 text-center">
      <WaveText as="h2" trigger="always" className="text-5xl font-bold tracking-tight">
        Hello there
      </WaveText>
      <p className="text-sm text-muted-foreground">
        Hover the button:{" "}
        <a href="#" className="inline-flex h-9 items-center rounded-full bg-primary px-4 font-medium text-primary-foreground">
          <WaveText>Get started</WaveText>
        </a>
      </p>
    </div>
  );
}
