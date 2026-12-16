"use client";

import { useState } from "react";
import { AlertTriangle, Bell, CheckCircle2, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";
import { Tracker } from "@/registry/ui/data-viz";
import { toast } from "@/registry/ui/toast";

type Status = "ok" | "warn" | "down" | "none";
// Deterministic 90-day histories with a few incidents.
const history = (seed: number, bad: number[] = [], warn: number[] = []) =>
  Array.from({ length: 90 }, (_, i) => {
    const s: Status = bad.includes(i) ? "down" : warn.includes(i) ? "warn" : "ok";
    const day = new Date(2026, 7, 29 + i).toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return { status: s, tooltip: `${day}: ${s === "ok" ? "No incidents" : s === "warn" ? "Degraded performance" : "Outage"}` };
  }).map((d, i) => (seed && i < seed ? { status: "none" as Status, tooltip: "No data" } : d));

const SERVICES = [
  { name: "Website", uptime: "100%", data: history(0) },
  { name: "API", uptime: "99.96%", data: history(0, [61], [62, 83]) },
  { name: "Dashboard", uptime: "99.99%", data: history(0, [], [61]) },
  { name: "Builds", uptime: "99.91%", data: history(0, [34, 88], [35]), now: "warn" as const },
  { name: "Edge functions", uptime: "100%", data: history(40) },
];

const INCIDENTS = [
  { date: "Today", title: "Slower builds in one region", status: "Monitoring", tone: "warn", updates: ["14:20 UTC: We moved build traffic to a healthy region. Queue times are back to normal and we're watching closely.", "13:55 UTC: Builds in one region are queuing for up to 6 minutes. We're investigating."] },
  { date: "Oct 29", title: "API errors for some requests", status: "Resolved", tone: "ok", updates: ["Resolved after 23 minutes. A bad config push caused 2% of requests to fail; we've added a check so it can't happen again."] },
  { date: "Oct 2", title: "Build failures", status: "Resolved", tone: "ok", updates: ["A dependency mirror was unreachable for 40 minutes. Builds have been retried automatically."] },
];

/** A public status page: overall status, 90-day uptime per service, current and past incidents, and subscribe. */
export default function StatusPageBlock() {
  const [open, setOpen] = useState<number | null>(0);
  const degraded = SERVICES.some((s) => s.now === "warn");
  return (
    <div className="w-full rounded-2xl border bg-background text-foreground">
      <header className="flex items-center gap-3 border-b px-5 py-4 sm:px-8">
        <span className="flex items-center gap-2 font-semibold">
          <span className="grid size-7 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">s</span>
          synccn status
        </span>
        <Button size="sm" variant="outline" className="ml-auto" onClick={() => toast.success("Subscribed", { description: "Example only: you'd get incident updates by email." })}>
          <Bell /> Subscribe
        </Button>
      </header>
      <div className="mx-auto grid max-w-3xl gap-8 px-5 py-8 sm:px-8">
        <div className={cn("flex items-center gap-3 rounded-2xl p-5 text-white", degraded ? "bg-warning text-black" : "bg-success")} role="status">
          {degraded ? <AlertTriangle className="size-6 shrink-0" /> : <CheckCircle2 className="size-6 shrink-0" />}
          <div>
            <p className="text-lg font-semibold">{degraded ? "Some systems are degraded" : "All systems operational"}</p>
            <p className="text-sm opacity-80">Example status page · updated a minute ago</p>
          </div>
        </div>

        <section className="grid gap-1 rounded-2xl border p-5" aria-labelledby="sp-svc">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="sp-svc" className="font-semibold">
              Services
            </h2>
            <span className="text-xs text-muted-foreground">Last 90 days</span>
          </div>
          {SERVICES.map((s) => (
            <div key={s.name} className="grid gap-2 border-t py-4 first-of-type:border-t-0 first-of-type:pt-1">
              <div className="flex items-center gap-2 text-sm">
                <span className={cn("size-2 rounded-full", s.now === "warn" ? "bg-warning" : "bg-success")} />
                <span className="font-medium">{s.name}</span>
                <span className={cn("text-xs", s.now === "warn" ? "text-amber-700 dark:text-warning" : "text-muted-foreground")}>{s.now === "warn" ? "Degraded" : "Operational"}</span>
                <span className="ml-auto shrink-0 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{s.uptime}<span className="max-sm:hidden"> uptime</span></span>
              </div>
              <Tracker data={s.data} className="[&>div]:h-7" />
            </div>
          ))}
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>90 days ago</span>
            <span>Today</span>
          </div>
        </section>

        <section className="grid gap-3" aria-labelledby="sp-inc">
          <h2 id="sp-inc" className="font-semibold">
            Incidents
          </h2>
          {INCIDENTS.map((inc, i) => (
            <article key={inc.title} className="rounded-xl border">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <span className={cn("size-2 shrink-0 rounded-full", inc.tone === "warn" ? "bg-warning" : "bg-success")} />
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate text-sm font-medium">{inc.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {inc.date} · {inc.status}
                  </span>
                </span>
                <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open === i && "rotate-180")} />
              </button>
              {open === i && (
                <ol className="grid animate-in gap-3 border-t px-4 py-3">
                  {inc.updates.map((u) => (
                    <li key={u} className="border-l-2 pl-3 text-sm leading-relaxed text-muted-foreground">
                      {u}
                    </li>
                  ))}
                </ol>
              )}
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
