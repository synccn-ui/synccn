import { Lamp } from "@/registry/ui/lamp";

export default function LampDemo() {
  return (
    <Lamp className="max-w-2xl rounded-2xl">
      <h3 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        Build lamps
        <br />
        the right way
      </h3>
      <p className="text-sm text-white/55">The light opens as the section scrolls into view</p>
    </Lamp>
  );
}
