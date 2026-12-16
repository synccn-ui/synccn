"use client";

import { useState } from "react";
import { ReviewCenter } from "@/registry/ui/review-center";

export default function ReviewCenterDemo() {
  const [log, setLog] = useState<string[]>([]);
  return (
    <div className="grid w-full max-w-lg gap-3">
      <ReviewCenter
        onDecide={(item, d) => setLog((l) => [`${d}: ${item.action}`, ...l].slice(0, 3))}
        items={[
          { id: "1", agent: "Support agent", action: "Reply to a customer asking about a refund", risk: "medium", preview: "Hi! I've started a refund for your last invoice. It should reach your card in 5–10 days." },
          { id: "2", agent: "Billing agent", action: "Refund $640 to an annual customer", risk: "high", preview: "refund(invoice: inv_example, amount: 640.00, reason: 'downgrade')" },
          { id: "3", agent: "Docs agent", action: "Fix 3 typos on the pricing page", risk: "low", preview: <span className="whitespace-pre">{"- recieve → receive\n- seperate → separate\n- occured → occurred"}</span> },
          { id: "4", agent: "Ops agent", action: "Restart the queue workers", risk: "medium" },
        ]}
      />
      <ul className="grid gap-0.5 text-[13px] text-muted-foreground" aria-live="polite">
        {log.length ? log.map((l, i) => <li key={i} className="truncate capitalize">{l}</li>) : <li>Use the buttons or press A, E, R or S</li>}
      </ul>
    </div>
  );
}
