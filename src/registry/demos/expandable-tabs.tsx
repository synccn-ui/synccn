"use client";

import { useState } from "react";
import { Bell, HelpCircle, Home, Lock, Settings, Shield } from "lucide-react";
import { ExpandableTabs } from "@/registry/ui/expandable-tabs";

export default function ExpandableTabsDemo() {
  const [tab, setTab] = useState<string | null>("home");
  return (
    <div className="grid justify-items-center gap-4">
      <ExpandableTabs
        value={tab}
        onValueChange={setTab}
        tabs={[
          { id: "home", label: "Home", icon: Home },
          { id: "alerts", label: "Notifications", icon: Bell },
          { type: "separator" },
          { id: "settings", label: "Settings", icon: Settings },
          { id: "help", label: "Support", icon: HelpCircle },
          { id: "security", label: "Security", icon: Shield },
          { id: "privacy", label: "Privacy", icon: Lock },
        ]}
      />
      <p className="text-[13px] text-muted-foreground">{tab ? `Selected: ${tab}` : "Nothing selected"}</p>
    </div>
  );
}
