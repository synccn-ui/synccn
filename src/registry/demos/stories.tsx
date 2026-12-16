import { Stories } from "@/registry/ui/stories";

const bg = (h: number) => ({ background: `linear-gradient(160deg, oklch(0.6 0.16 ${h}), oklch(0.25 0.08 ${h + 60}))` });
const slide = (h: number, kicker: string, title: string, body: string) => (
  <div className="grid size-full content-end gap-2 p-6 pb-10" style={bg(h)}>
    <p className="text-xs font-medium uppercase tracking-widest text-white/70">{kicker}</p>
    <p className="text-3xl font-bold leading-tight tracking-tight">{title}</p>
    <p className="text-sm text-white/80">{body}</p>
  </div>
);
const thumb = (h: number, letter: string) => (
  <span className="grid size-full place-items-center text-sm font-bold text-white" style={bg(h)}>
    {letter}
  </span>
);

export default function StoriesDemo() {
  return (
    <Stories
      className="max-w-full"
      stories={[
        { id: "new", title: "What's new", thumbnail: thumb(260, "N"), slides: [slide(260, "Release", "43 new components", "Inputs, charts, AI pieces and effects."), slide(300, "Release", "Four new blocks", "Landing, mail, files and a product page.")] },
        { id: "tips", title: "Tips", thumbnail: thumb(160, "T"), slides: [slide(160, "Tip", "Press ⌘K", "Jump to any component from anywhere in the docs."), slide(190, "Tip", "synccn update", "Pull fixes without losing your edits.")] },
        { id: "themes", title: "Themes", thumbnail: thumb(30, "Th"), slides: [slide(30, "Themes", "Make it yours", "Pick a brand colour, base and radius, then copy the CSS.")] },
        { id: "blocks", title: "Blocks", thumbnail: thumb(330, "B"), slides: [slide(330, "Blocks", "Whole pages", "Dashboards, billing, CRM and more, ready to adapt.")] },
      ]}
    />
  );
}
