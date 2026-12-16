"use client";

import { useRef, useState } from "react";
import { PullToRefresh } from "@/registry/ui/pull-to-refresh";

interface Post {
  id: number;
  name: string;
  handle: string;
  text: string;
  time: string;
}

const seed: Post[] = [
  { id: 1, name: "Maya Chen", handle: "maya", text: "Shipped dark mode for the dashboard. Took three tries to get the charts right.", time: "12m" },
  { id: 2, name: "Leo Park", handle: "leop", text: "Hot take: most loading spinners should be skeletons.", time: "34m" },
  { id: 3, name: "Sara Ruiz", handle: "sara", text: "Our p95 dropped from 480 ms to 210 ms after moving auth to the edge.", time: "1h" },
  { id: 4, name: "Omar Haddad", handle: "omar", text: "Reminder that prefers-reduced-motion exists. Use it.", time: "2h" },
  { id: 5, name: "Ines Costa", handle: "ines", text: "Wrote up how we test pull-to-refresh on real devices. Link in bio.", time: "3h" },
];

const incoming: Omit<Post, "id" | "time">[] = [
  { name: "Kenji Mori", handle: "kenji", text: "New release is out: smaller bundle, faster cold starts." },
  { name: "Priya Nair", handle: "priya", text: "Pairing on the onboarding flow today. Fewer steps, clearer copy." },
  { name: "Tom Becker", handle: "tomb", text: "If your list jumps when new items arrive, keep the scroll anchored." },
  { name: "Ava Lindqvist", handle: "ava", text: "Coffee, then accessibility audit. In that order." },
];

const initials = (n: string) => n.split(" ").map((p) => p[0]).join("");

export default function PullToRefreshDemo() {
  const [posts, setPosts] = useState(seed);
  const next = useRef(0);

  const refresh = async () => {
    await new Promise((r) => setTimeout(r, 1200));
    const p = incoming[next.current++ % incoming.length];
    setPosts((list) => [{ ...p, id: Date.now(), time: "now" }, ...list]);
  };

  return (
    <div className="mx-auto flex h-[520px] w-full max-w-[360px] flex-col overflow-hidden rounded-[2rem] border-[6px] border-foreground/10 bg-background shadow-xl">
      <div className="border-b px-4 pb-2.5 pt-4">
        <p className="text-base font-semibold tracking-tight">Following</p>
        <p className="text-xs text-muted-foreground">Pull down, drag with the mouse, or press R</p>
      </div>
      <PullToRefresh onRefresh={refresh}>
        <ul className="divide-y">
          {posts.map((p) => (
            <li key={p.id} className={p.time === "now" ? "animate-in" : undefined}>
              <article className="flex gap-3 px-4 py-3.5">
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                  {initials(p.name)}
                </span>
                <div className="grid min-w-0 gap-0.5">
                  <p className="truncate text-sm">
                    <span className="font-semibold">{p.name}</span> <span className="text-muted-foreground">@{p.handle} · {p.time}</span>
                  </p>
                  <p className="text-sm leading-relaxed text-foreground/85">{p.text}</p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </PullToRefresh>
    </div>
  );
}
