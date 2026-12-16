import { Starfield } from "@/registry/ui/starfield";

export default function StarfieldDemo() {
  return (
    <Starfield className="grid h-80 w-full max-w-2xl place-items-center rounded-2xl" interval={2}>
      <div className="grid gap-2 px-6 text-center">
        <p className="text-3xl font-semibold tracking-tight sm:text-4xl">Shoot for the stars</p>
        <p className="text-sm text-white/60">Twinkling stars with the odd shooting star</p>
      </div>
    </Starfield>
  );
}
