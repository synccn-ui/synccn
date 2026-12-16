"use client";

import { useState } from "react";
import { BookOpen, Bot, MessageSquare, PenLine, Send, Ticket } from "lucide-react";
import { FlowEditor, type FlowEdge, type FlowNode, type FlowSelection } from "@/registry/ui/flow-editor";

const initialNodes: FlowNode[] = [
  { id: "trigger", title: "New support email", subtitle: "Trigger · Gmail", icon: MessageSquare, status: "success", inputs: [], position: { x: 0, y: 112 } },
  {
    id: "classify",
    title: "Classify intent",
    subtitle: "claude-haiku · 0.4s",
    icon: Bot,
    status: "success",
    outputs: [
      { id: "question", label: "Question" },
      { id: "bug", label: "Bug report" },
    ],
    position: { x: 288, y: 96 },
  },
  { id: "search", title: "Search docs", subtitle: "Vector store · top 5", icon: BookOpen, status: "running", position: { x: 592, y: 0 } },
  { id: "ticket", title: "Create ticket", subtitle: "Linear · Support team", icon: Ticket, status: "idle", position: { x: 592, y: 224 } },
  { id: "draft", title: "Draft reply", subtitle: "claude-sonnet", icon: PenLine, status: "idle", position: { x: 880, y: 112 } },
  { id: "send", title: "Send reply", subtitle: "Needs approval", icon: Send, status: "idle", outputs: [], position: { x: 1168, y: 112 } },
];

const initialEdges: FlowEdge[] = [
  { id: "e1", source: "trigger", target: "classify" },
  { id: "e2", source: "classify", sourcePort: "question", target: "search", animated: true },
  { id: "e3", source: "classify", sourcePort: "bug", target: "ticket" },
  { id: "e4", source: "search", target: "draft", label: "5 sources" },
  { id: "e5", source: "ticket", target: "draft", label: "ticket link" },
  { id: "e6", source: "draft", target: "send" },
];

export default function FlowEditorDemo() {
  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState(initialEdges);
  const [selection, setSelection] = useState<FlowSelection>({ nodes: [], edges: [] });
  const picked = selection.nodes.length === 1 ? nodes.find((n) => n.id === selection.nodes[0]) : undefined;

  return (
    <div className="grid w-full max-w-4xl gap-2">
      <FlowEditor
        nodes={nodes}
        onNodesChange={setNodes}
        edges={edges}
        onEdgesChange={setEdges}
        onSelectionChange={setSelection}
        aria-label="Support agent workflow"
        className="h-[420px] sm:h-[480px]"
      />
      <p className="px-1 text-xs text-muted-foreground" aria-live="polite">
        {picked
          ? `${picked.title}: ${edges.filter((e) => e.target === picked.id).length} in, ${edges.filter((e) => e.source === picked.id).length} out`
          : selection.nodes.length + selection.edges.length > 0
            ? `${selection.nodes.length} nodes and ${selection.edges.length} edges selected`
            : `${nodes.length} nodes · ${edges.length} edges · drag from a port on the right of a node to connect`}
      </p>
    </div>
  );
}
