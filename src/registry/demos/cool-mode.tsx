import { Button } from "@/registry/ui/button";
import { CoolMode } from "@/registry/ui/cool-mode";

export default function CoolModeDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <CoolMode>
        <Button>Click me</Button>
      </CoolMode>
      <CoolMode particle="🚀">
        <Button variant="outline">Launch</Button>
      </CoolMode>
      <CoolMode particle="❤️" count={12}>
        <Button variant="secondary">Like</Button>
      </CoolMode>
    </div>
  );
}
