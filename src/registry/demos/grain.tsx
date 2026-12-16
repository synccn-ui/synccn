import { Grain } from "@/registry/ui/grain";

const bg = { background: "radial-gradient(120% 90% at 10% 0%, oklch(0.72 0.16 30), transparent 60%), radial-gradient(100% 80% at 100% 100%, oklch(0.55 0.2 290), transparent 60%), oklch(0.3 0.08 270)" };

export default function GrainDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
      <div className="relative grid h-56 place-items-center overflow-hidden rounded-2xl text-white" style={bg}>
        <span className="text-sm font-medium">Without grain</span>
      </div>
      <div className="relative grid h-56 place-items-center overflow-hidden rounded-2xl text-white" style={bg}>
        <Grain opacity={0.35} animated />
        <span className="relative z-20 text-sm font-medium">With grain</span>
      </div>
    </div>
  );
}
