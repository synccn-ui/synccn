"use client";

import { useState } from "react";
import { Building2, Rocket, User } from "lucide-react";
import { RadioCards } from "@/registry/ui/radio-cards";

export default function RadioCardsDemo() {
  const [plan, setPlan] = useState("team");
  return (
    <div className="grid w-full max-w-2xl gap-3">
      <RadioCards
        aria-label="Plan"
        columns={3}
        value={plan}
        onValueChange={setPlan}
        options={[
          { value: "personal", label: "Personal", description: "One seat, unlimited projects.", icon: User },
          { value: "team", label: "Team", description: "Up to 20 seats and shared workspaces.", icon: Rocket },
          { value: "enterprise", label: "Enterprise", description: "SSO, audit logs and a support plan.", icon: Building2, disabled: true },
        ]}
      />
      <p className="text-[13px] text-muted-foreground">Selected: {plan}. Arrow keys move the selection.</p>
    </div>
  );
}
