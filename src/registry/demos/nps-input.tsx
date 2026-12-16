"use client";

import { useState } from "react";
import { NpsInput } from "@/registry/ui/nps-input";
import { Textarea } from "@/registry/ui/textarea";

export default function NpsInputDemo() {
  const [score, setScore] = useState<number | null>(null);
  return (
    <div className="grid w-full max-w-xl gap-4 rounded-2xl border bg-card p-5">
      <NpsInput value={score} onValueChange={setScore} />
      {score !== null && (
        <label className="grid animate-in gap-1.5">
          <span className="text-sm font-medium">{score <= 6 ? "What should we do better?" : score <= 8 ? "What would make it a 10?" : "What do you like most?"}</span>
          <Textarea rows={3} placeholder="Optional" />
        </label>
      )}
    </div>
  );
}
