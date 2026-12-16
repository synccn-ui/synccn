import { BackgroundBeams } from "@/registry/ui/background-beams";
import { Button } from "@/registry/ui/button";

export default function BackgroundBeamsDemo() {
  return (
    <BackgroundBeams className="grid h-80 w-full max-w-3xl place-items-center rounded-2xl border bg-[oklch(0.15_0.01_265)] text-white">
      <div className="grid justify-items-center gap-4 px-6 text-center">
        <p className="text-4xl font-bold tracking-tight">Join the waitlist</p>
        <p className="max-w-sm text-sm text-white/65">Be the first to know when the next release ships.</p>
        <Button className="bg-white text-black hover:bg-white/90">Get early access</Button>
      </div>
    </BackgroundBeams>
  );
}
