"use client";

import { useState } from "react";
import { Bot, Gift, Sparkles, Workflow } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { WhatsNew } from "@/registry/ui/whats-new";

const art = (h: number, Icon: typeof Bot) => (
  <div className="grid size-full place-items-center" style={{ background: `radial-gradient(circle at 30% 20%, oklch(0.8 0.12 ${h}), oklch(0.4 0.14 ${h + 50}))` }}>
    <span className="grid size-20 place-items-center rounded-3xl bg-white/15 text-white shadow-xl ring-1 ring-white/30 backdrop-blur">
      <Icon className="size-9" />
    </span>
  </div>
);

export default function WhatsNewDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Gift /> What's new
      </Button>
      <WhatsNew
        open={open}
        onOpenChange={setOpen}
        slides={[
          { tag: "New", title: "Agent interfaces", body: "Approvals, live status, traces and steering for AI agents, in 25 new components.", media: art(265, Bot) },
          { tag: "New", title: "Automations", body: "Trigger a workflow from any event and watch every step run.", media: art(160, Workflow) },
          { tag: "Improved", title: "Faster everything", body: "Pages load 40% faster and the command menu opens instantly.", media: art(30, Sparkles) },
        ]}
      />
    </>
  );
}
