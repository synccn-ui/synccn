import { Button } from "@/registry/ui/button";
import { ClickSpark } from "@/registry/ui/click-spark";

export default function ClickSparkDemo() {
  return (
    <ClickSpark className="grid h-64 w-full max-w-xl place-items-center rounded-2xl border bg-card text-primary">
      <div className="grid justify-items-center gap-3">
        <Button>Click me</Button>
        <p className="text-[13px] text-muted-foreground">or anywhere in this box</p>
      </div>
    </ClickSpark>
  );
}
