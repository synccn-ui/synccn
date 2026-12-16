import { TracingBeam } from "@/registry/ui/tracing-beam";

const entries = [
  { v: "v2.4", title: "Saved views", body: "Save a table's filters, sort and columns as a named view and share it by link. Views sync for everyone on the team." },
  { v: "v2.3", title: "Live cursors", body: "See where teammates are on the page. Cursors fade after a few seconds of stillness so they never get in the way." },
  { v: "v2.2", title: "Faster tables", body: "Rows render only when they're on screen, so a hundred thousand of them scroll as smoothly as twenty." },
  { v: "v2.1", title: "Keyboard shortcuts", body: "Every action now has a shortcut, and pressing ? lists them all." },
];

export default function TracingBeamDemo() {
  return (
    <div className="h-96 w-full max-w-xl overflow-y-auto rounded-xl border bg-card px-5 py-8">
      <TracingBeam>
        <div className="grid gap-12 pb-40">
          {entries.map((e) => (
            <article key={e.v} className="grid gap-2">
              <span className="w-fit rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs">{e.v}</span>
              <h3 className="text-lg font-semibold">{e.title}</h3>
              <div className="h-28 rounded-xl bg-gradient-to-br from-muted to-muted/30" aria-hidden />
              <p className="text-sm leading-relaxed text-muted-foreground">{e.body}</p>
            </article>
          ))}
        </div>
      </TracingBeam>
    </div>
  );
}
