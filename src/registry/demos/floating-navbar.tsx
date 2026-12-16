import { BookOpen, Box, Home, LayoutTemplate } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { FloatingNavbar } from "@/registry/ui/floating-navbar";

export default function FloatingNavbarDemo() {
  return (
    <div className="h-96 w-full max-w-2xl overflow-y-auto rounded-xl border bg-muted/30">
      <FloatingNavbar
        position="sticky"
        current="#components"
        items={[
          { label: "Home", href: "#home", icon: Home },
          { label: "Components", href: "#components", icon: Box },
          { label: "Blocks", href: "#blocks", icon: LayoutTemplate },
          { label: "Docs", href: "#docs", icon: BookOpen },
        ]}
        action={
          <Button size="sm" className="rounded-full">
            Get started
          </Button>
        }
      />
      <div className="grid gap-4 p-6 pt-10">
        <p className="text-center text-sm text-muted-foreground">Scroll down to hide the bar, up to bring it back</p>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-28 rounded-xl border bg-card" aria-hidden />
        ))}
      </div>
    </div>
  );
}
