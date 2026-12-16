"use client";

import { useEffect, useState } from "react";
import { Activity, Bot, DollarSign, Hand, LayoutDashboard, ListChecks, Settings, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import { AgentInbox, type InboxTask } from "@/registry/ui/agent-inbox";
import { AgentMonitor, type AgentStatus } from "@/registry/ui/agent-monitor";
import { ApprovalCard } from "@/registry/ui/approval-card";
import { AutonomyDial } from "@/registry/ui/autonomy-dial";
import { SegmentedControl } from "@/registry/ui/segmented-control";
import { toast } from "@/registry/ui/toast";
import { TraceWaterfall } from "@/registry/ui/trace-waterfall";

const TASKS: InboxTask[] = [
  { id: "1", title: "Refund $640 to an annual customer", agent: "Billing agent", status: "needs-you", time: "2m ago", detail: "Over the $500 limit, so it needs a yes." },
  { id: "2", title: "Migrate 4 packages to React 19.3", agent: "Coding agent", status: "running", time: "started 9m ago", progress: 0.55 },
  { id: "3", title: "Summarize 31 support tickets", agent: "Support agent", status: "running", time: "started 2m ago", progress: 0.2 },
  { id: "4", title: "Sync contacts with the CRM", agent: "Sync agent", status: "failed", time: "14m ago", detail: "The API key expired." },
  { id: "5", title: "Translate the pricing page", agent: "Docs agent", status: "done", time: "1h ago", detail: "Opened a pull request." },
];
const NAV = [
  { icon: LayoutDashboard, label: "Overview" },
  { icon: ListChecks, label: "Tasks" },
  { icon: Bot, label: "Agents" },
  { icon: Activity, label: "Traces" },
  { icon: Settings, label: "Settings" },
];

/** A control center for AI agents: stats, a task inbox, live agent cards, an approval waiting for you, a run trace and autonomy settings. */
export default function AgentControlBlock() {
  const [tasks, setTasks] = useState(TASKS);
  const [range, setRange] = useState("24h");
  const [coder, setCoder] = useState<AgentStatus>("running");
  const [tick, setTick] = useState(0);
  const [approval, setApproval] = useState(true);
  useEffect(() => {
    const t = setInterval(() => {
      setTick((n) => n + 1);
      setTasks((ts) => ts.map((x) => (x.status === "running" ? (x.progress! >= 0.95 ? { ...x, status: "done", time: "just now", detail: "Finished" } : { ...x, progress: Math.min(1, x.progress! + 0.03) }) : x)));
    }, 1200);
    return () => clearInterval(t);
  }, []);
  const set = (id: string, p: Partial<InboxTask>) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const waiting = tasks.filter((t) => t.status === "needs-you").length + (approval ? 1 : 0);
  const STEPS = ["Reading package.json files", "Updating dependencies", "Fixing type errors in 3 files", "Running the test suite"];
  const step = Math.min(STEPS.length - 1, Math.floor(tick / 4));

  const stats = [
    { icon: Bot, label: "Agents running", value: String(tasks.filter((t) => t.status === "running").length + 1) },
    { icon: Hand, label: "Waiting on you", value: String(waiting), tone: waiting ? "text-amber-600 dark:text-warning" : "" },
    { icon: DollarSign, label: `Spend (${range})`, value: range === "24h" ? "$18.40" : range === "7d" ? "$112.90" : "$486.20" },
    { icon: Timer, label: "Median run", value: range === "24h" ? "3m 12s" : "3m 40s" },
  ];

  return (
    <div className="flex min-h-[760px] w-full overflow-hidden rounded-2xl border bg-background text-foreground">
      <aside className="hidden w-52 shrink-0 flex-col gap-1 border-r bg-muted/30 p-3 lg:flex" aria-label="Sections">
        <p className="flex items-center gap-2 px-2 pb-3 pt-1 font-semibold">
          <span className="grid size-6 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">s</span> Agents
        </p>
        {NAV.map((n, i) => (
          <a key={n.label} href="#" aria-current={i === 0 ? "page" : undefined} className={cn("flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm", i === 0 ? "bg-accent font-medium" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}>
            <n.icon className="size-4" /> {n.label}
          </a>
        ))}
      </aside>
      <main className="grid min-w-0 flex-1 content-start gap-5 overflow-y-auto p-4 sm:p-6">
        <header className="flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <h2 className="text-xl font-semibold tracking-tight">Agent control center</h2>
            <p className="text-sm text-muted-foreground">Everything your agents are doing, and what needs you</p>
          </div>
          <SegmentedControl size="sm" aria-label="Time range" value={range} onValueChange={setRange} options={["24h", "7d", "30d"].map((v) => ({ value: v, label: v }))} />
        </header>

        <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="grid gap-1 rounded-xl border bg-card p-4">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <s.icon className="size-3.5" /> {s.label}
              </dt>
              <dd className={cn("text-2xl font-semibold tabular-nums tracking-tight", s.tone)}>{s.value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
          <div className="grid min-w-0 content-start gap-5">
            <AgentInbox
              tasks={tasks}
              onApprove={(t) => set(t.id, { status: "done", detail: "Approved by you", time: "just now" })}
              onReject={(t) => set(t.id, { status: "failed", detail: "Rejected by you", time: "just now" })}
              onRetry={(t) => set(t.id, { status: "running", progress: 0.05, detail: undefined, time: "just now" })}
              onOpen={(t) => toast(t.title, { description: "Example: this would open the task" })}
            />
            <section className="grid gap-2" aria-labelledby="trace-h">
              <h2 id="trace-h" className="text-sm font-semibold">
                Latest run: support-agent
              </h2>
              <TraceWaterfall
                spans={[
                  { id: "run", name: "support-agent", kind: "agent", start: 0, duration: 8200 },
                  { id: "p", parent: "run", name: "plan", kind: "llm", start: 60, duration: 1300, tokens: 1620, cost: 0.0055 },
                  { id: "k", parent: "run", name: "search_help_center", kind: "tool", start: 1400, duration: 540 },
                  { id: "c", parent: "run", name: "get_customer", kind: "tool", start: 1400, duration: 300 },
                  { id: "w", parent: "run", name: "write_reply", kind: "llm", start: 2000, duration: 5900, tokens: 3900, cost: 0.021 },
                  { id: "s", parent: "run", name: "send_email", kind: "tool", start: 7950, duration: 220 },
                ]}
              />
            </section>
          </div>
          <div className="grid min-w-0 content-start gap-5">
            {approval && (
              <ApprovalCard
                agent="Deploy agent"
                action="Deploy web@4f2c1a to production"
                risk="high"
                preview={"3 commits · 12 files changed\nmigrations: none\nchecks: 214 passed"}
                onApprove={() => (setApproval(false), toast.success("Deploy approved", { description: "Example only" }))}
                onDeny={() => setApproval(false)}
              />
            )}
            <AgentMonitor
              name="Coding agent"
              task="Migrate 4 packages to React 19.3"
              status={coder}
              current={STEPS[step]}
              steps={STEPS.slice(0, step + 1).map((l, i) => ({ label: l, status: i < step ? "done" : "running", time: i < step ? `${20 + i * 15}s` : undefined }))}
              cost={0.12 + tick * 0.01}
              budget={1}
              elapsed={`${9 + Math.floor(tick / 50)}m`}
              onPause={() => setCoder("paused")}
              onResume={() => setCoder("running")}
              onStop={() => setCoder("failed")}
            />
            <section className="grid gap-3 rounded-2xl border bg-card p-4" aria-labelledby="auto-h">
              <h2 id="auto-h" className="text-sm font-semibold">
                Default autonomy
              </h2>
              <AutonomyDial lockedActions={["Deploy to production", "Refunds over $500", "Email customers"]} />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
