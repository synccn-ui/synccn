"use client";

import { useState } from "react";
import { VanishInput } from "@/registry/ui/vanish-input";

export default function VanishInputDemo() {
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div className="grid w-full max-w-lg gap-4">
      <p className="text-center text-xl font-semibold tracking-tight">Ask anything</p>
      <VanishInput
        placeholders={["How do I add dark mode?", "Make the table sortable", "Which chart fits monthly revenue?", "Write a pricing page"]}
        onSubmit={(v) => setSent((s) => [v, ...s].slice(0, 3))}
      />
      <ul className="grid gap-1 text-center text-[13px] text-muted-foreground" aria-live="polite">
        {sent.length ? sent.map((s, i) => <li key={`${s}-${i}`}>Sent: {s}</li>) : <li>Type something and press Enter</li>}
      </ul>
    </div>
  );
}
