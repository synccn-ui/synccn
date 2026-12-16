import { TokenFlow } from "@/registry/ui/token-flow";

export default function TokenFlowDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-2">
      <div className="flex items-baseline justify-between">
        <p className="font-semibold">Where this week's tokens went</p>
        <p className="text-sm text-muted-foreground">4.1M tokens</p>
      </div>
      <TokenFlow
        format={(v) => `${(v / 1000).toFixed(0)}k`}
        nodes={[
          { id: "sys", label: "System prompt", column: 0 },
          { id: "files", label: "Files", column: 0 },
          { id: "chat", label: "Chat history", column: 0 },
          { id: "tools", label: "Tool results", column: 0 },
          { id: "fast", label: "Fast model", column: 1, color: "oklch(0.66 0.15 165)" },
          { id: "smart", label: "Smart model", column: 1, color: "oklch(0.6 0.17 300)" },
          { id: "answers", label: "Answers", column: 2, color: "oklch(0.62 0.17 255)" },
          { id: "calls", label: "Tool calls", column: 2, color: "oklch(0.72 0.15 75)" },
          { id: "retry", label: "Retries", column: 2, color: "oklch(0.63 0.19 20)" },
        ]}
        links={[
          { source: "sys", target: "fast", value: 420000 },
          { source: "sys", target: "smart", value: 260000 },
          { source: "files", target: "smart", value: 1150000 },
          { source: "files", target: "fast", value: 210000 },
          { source: "chat", target: "fast", value: 640000 },
          { source: "chat", target: "smart", value: 330000 },
          { source: "tools", target: "smart", value: 780000 },
          { source: "tools", target: "fast", value: 310000 },
          { source: "fast", target: "answers", value: 980000 },
          { source: "fast", target: "calls", value: 470000 },
          { source: "fast", target: "retry", value: 130000 },
          { source: "smart", target: "answers", value: 1640000 },
          { source: "smart", target: "calls", value: 610000 },
          { source: "smart", target: "retry", value: 270000 },
        ]}
      />
    </div>
  );
}
