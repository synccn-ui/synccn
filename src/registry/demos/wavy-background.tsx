import { WavyBackground } from "@/registry/ui/wavy-background";

export default function WavyBackgroundDemo() {
  return (
    <WavyBackground className="grid h-80 w-full max-w-3xl place-items-center rounded-2xl border bg-black">
      <div className="px-6 text-center text-white">
        <p className="text-4xl font-bold tracking-tight">Make it flow</p>
        <p className="mt-2 text-sm text-white/70">Soft waves for heroes and sign-up pages</p>
      </div>
    </WavyBackground>
  );
}
