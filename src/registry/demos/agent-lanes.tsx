import { AgentLanes } from "@/registry/ui/agent-lanes";

export default function AgentLanesDemo() {
  return (
    <AgentLanes
      className="max-w-3xl"
      now={74}
      duration={90}
      lanes={[
        { id: "lead", name: "Lead", segments: [{ start: 0, end: 8, activity: "thinking", label: "Planning" }, { start: 8, end: 52, activity: "idle" }, { start: 52, end: 60, activity: "thinking", label: "Reviewing drafts" }, { start: 60, end: 74, activity: "waiting", label: "Waiting for your approval" }] },
        { id: "research", name: "Research", segments: [{ start: 9, end: 14, activity: "thinking" }, { start: 14, end: 31, activity: "tool", label: "Browsing 6 pages" }, { start: 31, end: 36, activity: "thinking", label: "Summarizing" }] },
        { id: "writer", name: "Writer", segments: [{ start: 37, end: 50, activity: "thinking", label: "Drafting the post" }, { start: 50, end: 51, activity: "tool", label: "save_draft" }] },
        { id: "qa", name: "QA", segments: [{ start: 38, end: 44, activity: "tool", label: "check_links" }, { start: 44, end: 45, activity: "error", label: "2 broken links" }] },
      ]}
      handoffs={[
        { from: "lead", to: "research", at: 8.5 },
        { from: "research", to: "writer", at: 36.5 },
        { from: "writer", to: "lead", at: 51.5 },
      ]}
    />
  );
}
