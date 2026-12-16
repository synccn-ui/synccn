import { Eye } from "lucide-react";
import { Pointer } from "@/registry/ui/pointer";

export default function PointerDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <Pointer label="synccn" className="grid h-48 place-items-center rounded-2xl border bg-card">
        <p className="text-sm text-muted-foreground">An arrow with a name tag</p>
      </Pointer>
      <Pointer
        className="h-48 overflow-hidden rounded-2xl border"
        cursor={
          <span className="grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-xs font-medium text-black shadow-lg">
            <Eye className="size-4" />
            View
          </span>
        }
      >
        <div className="grid size-full place-items-center bg-[linear-gradient(150deg,oklch(0.75_0.13_250),oklch(0.42_0.12_300))] text-sm font-medium text-white">A custom "View" bubble</div>
      </Pointer>
    </div>
  );
}
