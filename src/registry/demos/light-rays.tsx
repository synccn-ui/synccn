import { LightRays } from "@/registry/ui/light-rays";

export default function LightRaysDemo() {
  return (
    <LightRays className="grid h-80 w-full max-w-2xl place-items-center rounded-2xl border bg-[oklch(0.15_0.01_260)] text-white">
      <div className="grid gap-2 px-6 text-center">
        <p className="text-3xl font-semibold tracking-tight sm:text-4xl">In the spotlight</p>
        <p className="text-sm text-white/60">Soft light from above, pure CSS</p>
      </div>
    </LightRays>
  );
}
