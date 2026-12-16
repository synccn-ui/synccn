import { TraceWaterfall } from "@/registry/ui/trace-waterfall";

export default function TraceWaterfallDemo() {
  return (
    <TraceWaterfall
      className="max-w-3xl"
      spans={[
        { id: "run", name: "support-agent", kind: "agent", start: 0, duration: 9400 },
        { id: "plan", parent: "run", name: "plan", kind: "llm", start: 80, duration: 1450, tokens: 1840, cost: 0.0062, detail: "model: fast · temperature 0" },
        { id: "kb", parent: "run", name: "search_help_center", kind: "tool", start: 1600, duration: 620, detail: 'query: "refund annual plan"' },
        { id: "crm", parent: "run", name: "get_customer", kind: "tool", start: 1600, duration: 380, detail: "id: cus_example" },
        { id: "billing", parent: "run", name: "billing-agent", kind: "agent", start: 2300, duration: 4300 },
        { id: "b1", parent: "billing", name: "list_invoices", kind: "tool", start: 2350, duration: 900 },
        { id: "b2", parent: "billing", name: "calculate_refund", kind: "llm", start: 3300, duration: 2900, tokens: 3120, cost: 0.0187, detail: "model: smart · 2 retries" },
        { id: "b3", parent: "billing", name: "create_refund", kind: "tool", start: 6250, duration: 300, error: true, detail: "403: refunds over $500 need approval" },
        { id: "reply", parent: "run", name: "write_reply", kind: "llm", start: 6750, duration: 2550, tokens: 2210, cost: 0.0094 },
      ]}
    />
  );
}
