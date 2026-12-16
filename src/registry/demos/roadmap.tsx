"use client";

import { useState } from "react";
import { Roadmap, type RoadmapItem } from "@/registry/ui/roadmap";

const START: RoadmapItem[] = [
  { id: "1", column: "now", title: "Vue and Svelte versions", description: "Same components, same API, three frameworks.", tags: ["Framework"], votes: 214, comments: 38 },
  { id: "2", column: "now", title: "Figma kit", description: "Every component as a Figma variant, synced with the tokens.", tags: ["Design"], votes: 156, comments: 12 },
  { id: "3", column: "next", title: "Charts with zoom and brush", tags: ["Charts"], votes: 98, comments: 9 },
  { id: "4", column: "next", title: "Theme builder: export to Tailwind v4", tags: ["Design", "Themes"], votes: 87, comments: 4 },
  { id: "5", column: "next", title: "RTL support for every component", tags: ["Accessibility"], votes: 61 },
  { id: "6", column: "later", title: "React Native port", tags: ["Framework"], votes: 302, comments: 51 },
  { id: "7", column: "later", title: "Visual regression tests in the CLI", tags: ["Tooling"], votes: 44 },
];

export default function RoadmapDemo() {
  const [items, setItems] = useState(START);
  const [voted, setVoted] = useState<string[]>([]);
  return (
    <Roadmap
      className="max-w-5xl"
      columns={[
        { id: "now", title: "Now", hint: "In progress", color: "oklch(0.7 0.16 155)" },
        { id: "next", title: "Next", hint: "Up soon", color: "oklch(0.65 0.17 255)" },
        { id: "later", title: "Later", hint: "Exploring", color: "oklch(0.65 0.02 260)" },
      ]}
      items={items}
      voted={voted}
      onVote={(i) => {
        const on = voted.includes(i.id);
        setVoted((v) => (on ? v.filter((x) => x !== i.id) : [...v, i.id]));
        setItems((xs) => xs.map((x) => (x.id === i.id ? { ...x, votes: (x.votes ?? 0) + (on ? -1 : 1) } : x)));
      }}
    />
  );
}
