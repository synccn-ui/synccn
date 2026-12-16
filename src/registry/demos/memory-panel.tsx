"use client";

import { useState } from "react";
import { MemoryPanel, type Memory } from "@/registry/ui/memory-panel";

const START: Memory[] = [
  { id: "1", text: "Prefers TypeScript and Tailwind for new projects", category: "Work", added: "2 weeks ago" },
  { id: "2", text: "Ships to Vercel; main branch deploys to production", category: "Work", added: "1 week ago" },
  { id: "3", text: "Likes short answers with code first, explanation after", category: "Style", added: "3 days ago" },
  { id: "4", text: "Uses dark mode everywhere", category: "Style", added: "Yesterday" },
  { id: "5", text: "Working on synccn, a React component library", category: "Projects", added: "Today" },
];

export default function MemoryPanelDemo() {
  const [memories, setMemories] = useState(START);
  const [paused, setPaused] = useState(false);
  return <MemoryPanel className="max-w-md" memories={memories} onMemoriesChange={setMemories} paused={paused} onPausedChange={setPaused} />;
}
