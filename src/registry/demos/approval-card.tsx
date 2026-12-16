"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { ApprovalCard } from "@/registry/ui/approval-card";
import { Button } from "@/registry/ui/button";

export default function ApprovalCardDemo() {
  const [key, setKey] = useState(0);
  return (
    <div key={key} className="grid w-full max-w-md gap-3">
      <ApprovalCard
        agent="Deploy agent"
        action="Run 2 migrations on the production database"
        risk="high"
        timeout={30}
        onApprove={() => {}}
        onDeny={() => {}}
        preview={
          <>
            <span className="text-success">+ ALTER TABLE invoices ADD COLUMN due_at timestamptz;</span>
            {"\n"}
            <span className="text-success">+ CREATE INDEX invoices_due_at ON invoices (due_at);</span>
          </>
        }
      />
      <ApprovalCard agent="Inbox agent" action="Send a reply to billing@example.com" risk="low" onApprove={() => {}} onDeny={() => {}} />
      <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => setKey((k) => k + 1)}>
        <RotateCcw /> Reset
      </Button>
    </div>
  );
}
