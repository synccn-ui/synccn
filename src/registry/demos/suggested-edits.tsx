"use client";

import { useState } from "react";
import { SuggestedEdits } from "@/registry/ui/suggested-edits";

const ORIGINAL = `export async function fetchUser(id) {
  const res = await fetch("/api/users/" + id);
  const data = await res.json();
  return data;
}

export function formatName(user) {
  // join first and last name
  var name = user.first + " " + user.last;
  return name;
}`;

const SUGGESTED = `export async function fetchUser(id: string): Promise<User> {
  const res = await fetch(\`/api/users/\${encodeURIComponent(id)}\`);
  if (!res.ok) throw new Error(\`Failed to load user \${id}: \${res.status}\`);
  return res.json();
}

export function formatName(user: User): string {
  return [user.first, user.last].filter(Boolean).join(" ");
}`;

const REASONS = [
  "Typed the id and return value, escaped the id, and failed loudly on non-2xx responses instead of parsing an error page.",
  "Typed the function, and skipped missing names so you never get a stray space.",
];

export default function SuggestedEditsDemo() {
  const [text, setText] = useState(ORIGINAL);
  const [done, setDone] = useState(false);
  return (
    <div className="grid w-full max-w-2xl gap-4">
      <SuggestedEdits title="lib/users.ts" original={ORIGINAL} suggested={SUGGESTED} reasons={REASONS} onChange={(t) => (setText(t), setDone(false))} onResolve={() => setDone(true)} />
      <div className="rounded-lg border bg-muted/40 p-3 text-xs">
        <p className="mb-1 font-medium text-muted-foreground">{done ? "Final file" : "Result so far"}</p>
        <pre className="overflow-x-auto font-mono leading-relaxed">{text}</pre>
      </div>
    </div>
  );
}
