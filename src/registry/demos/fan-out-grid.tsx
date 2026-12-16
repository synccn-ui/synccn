"use client";

import { useEffect, useState } from "react";
import { FanOutGrid, type FanOutTask } from "@/registry/ui/fan-out-grid";

const N = 18;
const WORKERS = 4;
const start = (): FanOutTask[] => Array.from({ length: N }, (_, i) => ({ id: String(i), label: `Interview ${String(i + 1).padStart(2, "0")}`, status: "queued" }));

export default function FanOutGridDemo() {
  const [tasks, setTasks] = useState(start);
  useEffect(() => {
    let tick = 0;
    const t = setInterval(() => {
      tick++;
      setTasks((ts) => {
        let next = ts.map((x, i) => {
          if (x.status !== "running") return x;
          const p = (x.progress ?? 0) + 0.25 + ((i * 7) % 3) * 0.08;
          if (p < 1) return { ...x, progress: p };
          // A couple of tasks fail on their first try to show retries.
          const fails = (i === 5 || i === 11) && !x.retries;
          return { ...x, progress: 1, status: fails ? "failed" : "done", cost: 0.012 + (i % 4) * 0.004 } as FanOutTask;
        });
        let busy = next.filter((x) => x.status === "running").length;
        next = next.map((x) => (x.status === "queued" && busy < WORKERS ? (busy++, { ...x, status: "running", progress: 0 }) : x));
        return next;
      });
      if (tick > 60) clearInterval(t);
    }, 600);
    return () => clearInterval(t);
  }, []);
  const left = tasks.filter((t) => t.status === "queued" || t.status === "running").length;
  return (
    <FanOutGrid
      className="max-w-2xl"
      title="Summarize 18 customer interviews"
      tasks={tasks}
      workers={WORKERS}
      eta={left ? `~${Math.ceil(left / WORKERS) * 3}s` : undefined}
      onRetry={(r) => setTasks((ts) => ts.map((x) => (x.id === r.id ? { ...x, status: "queued", retries: (x.retries ?? 0) + 1, progress: 0 } : x)))}
    />
  );
}
