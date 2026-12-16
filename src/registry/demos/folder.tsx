import { Folder } from "@/registry/ui/folder";

const shot = (h: number) => <span className="block size-full" style={{ background: `linear-gradient(150deg, oklch(0.8 0.1 ${h}), oklch(0.5 0.12 ${h + 50}))` }} />;
const note = (lines: number) => (
  <span className="grid gap-1 p-2">
    {Array.from({ length: lines }, (_, i) => (
      <span key={i} className="h-1 rounded-full bg-black/15" style={{ width: `${90 - ((i * 23) % 40)}%` }} />
    ))}
  </span>
);

export default function FolderDemo() {
  return (
    <div className="flex flex-wrap items-end justify-center gap-4">
      <Folder label="Screenshots" meta="128 files" items={[shot(250), shot(160), shot(30)]} />
      <Folder label="Docs" meta="12 files" color="oklch(0.62 0.15 255)" items={[note(6), note(5), note(7)]} />
      <Folder label="Brand" meta="1 file" color="oklch(0.64 0.18 330)" items={[shot(300)]} />
    </div>
  );
}
