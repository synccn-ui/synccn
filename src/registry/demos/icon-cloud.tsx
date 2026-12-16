import { Atom, Box, Braces, Cloud, Cpu, Database, FileCode2, Gauge, GitBranch, Bot, Globe, Layers, Lock, Package, Palette, Rocket, Server, Smartphone, Terminal, Wind, Workflow, Zap } from "lucide-react";
import { IconCloud } from "@/registry/ui/icon-cloud";

const icons = [Atom, Box, Braces, Cloud, Cpu, Database, FileCode2, Gauge, GitBranch, Bot, Globe, Layers, Lock, Package, Palette, Rocket, Server, Smartphone, Terminal, Wind, Workflow, Zap];

export default function IconCloudDemo() {
  return (
    <div className="grid justify-items-center gap-2">
      <IconCloud size={300}>
        {icons.map((Icon, i) => (
          <span key={i} className="grid size-10 place-items-center rounded-xl border bg-card shadow-sm">
            <Icon className="size-5" />
          </span>
        ))}
      </IconCloud>
      <p className="text-[13px] text-muted-foreground">Drag to spin</p>
    </div>
  );
}
