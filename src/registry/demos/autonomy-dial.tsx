import { AutonomyDial } from "@/registry/ui/autonomy-dial";

export default function AutonomyDialDemo() {
  return (
    <div className="grid w-full max-w-md gap-3 rounded-2xl border bg-card p-5">
      <p className="font-semibold">Coding agent</p>
      <AutonomyDial lockedActions={["Push to main", "Delete files", "Spend money", "Email customers"]} />
    </div>
  );
}
