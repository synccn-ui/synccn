import { CardStack } from "@/registry/ui/card-stack";

const notes = [
  { id: "1", tag: "Tip", text: "Press ⌘K anywhere on the docs to jump to a component." },
  { id: "2", tag: "New", text: "AI components: messages, reasoning, tool calls and sources." },
  { id: "3", tag: "Theme", text: "Change one colour in the theme editor and every component follows." },
  { id: "4", tag: "Blocks", text: "Billing, CRM and project management pages, ready to copy." },
];

export default function CardStackDemo() {
  return (
    <CardStack
      items={notes.map((n) => ({
        id: n.id,
        content: (
          <div className="grid h-full content-between gap-4">
            <span className="w-fit rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-primary">{n.tag}</span>
            <p className="text-lg font-medium leading-snug tracking-tight">{n.text}</p>
            <span className="text-xs text-muted-foreground">Hover to pause · cycles every 4s</span>
          </div>
        ),
      }))}
    />
  );
}
