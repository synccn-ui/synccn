"use client";

import { FileExplorer, type FileNode } from "@/registry/ui/file-explorer";
import { toast } from "@/registry/ui/toast";

// Tiny inline SVG "photos" so the demo works offline.
const img = (a: number, b: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.8 0.12 ${a})"/><stop offset="1" stop-color="oklch(0.45 0.14 ${b})"/></linearGradient></defs><rect width="160" height="120" fill="url(#g)"/><circle cx="118" cy="34" r="14" fill="white" fill-opacity=".7"/><path d="M0 120 L50 64 L84 96 L112 72 L160 120Z" fill="black" fill-opacity=".25"/></svg>`
  )}`;

const nodes: FileNode[] = [
  {
    id: "design",
    name: "Design",
    type: "folder",
    modified: "2026-11-27",
    children: [
      { id: "hero", name: "hero-banner.png", type: "file", size: 1_840_000, modified: "2026-11-27", url: img(250, 300) },
      { id: "settings", name: "settings-v2.png", type: "file", size: 1_220_000, modified: "2026-11-26", url: img(30, 80) },
      { id: "components", name: "components.fig", type: "file", size: 8_400_000, modified: "2026-11-25", kind: "Figma file" },
      {
        id: "icons",
        name: "Icons",
        type: "folder",
        modified: "2026-11-02",
        children: [
          { id: "logo", name: "logo.svg", type: "file", size: 4_200, modified: "2026-10-30", url: img(160, 200) },
          { id: "favicon", name: "favicon.png", type: "file", size: 2_900, modified: "2026-10-30", url: img(200, 260) },
        ],
      },
    ],
  },
  {
    id: "marketing",
    name: "Marketing",
    type: "folder",
    modified: "2026-11-28",
    children: [
      { id: "launch", name: "launch-post.md", type: "file", size: 9_800, modified: "2026-11-28" },
      { id: "og", name: "og-image.jpg", type: "file", size: 380_000, modified: "2026-11-28", url: img(300, 340) },
      { id: "budget", name: "q1-budget.xlsx", type: "file", size: 52_000, modified: "2026-11-20" },
      { id: "promo", name: "promo-cut.mp4", type: "file", size: 48_600_000, modified: "2026-11-18" },
    ],
  },
  {
    id: "releases",
    name: "Releases",
    type: "folder",
    modified: "2026-11-24",
    children: [
      { id: "changelog", name: "changelog.md", type: "file", size: 14_000, modified: "2026-11-24" },
      { id: "v2", name: "v2.4.0", type: "folder", modified: "2026-11-24", children: [{ id: "build", name: "build.zip", type: "file", size: 24_500_000, modified: "2026-11-24" }] },
    ],
  },
  { id: "archive", name: "Archive", type: "folder", modified: "2026-08-01", children: [] },
  { id: "roadmap", name: "roadmap.pdf", type: "file", size: 412_000, modified: "2026-11-21" },
  { id: "theme", name: "theme.css", type: "file", size: 6_200, modified: "2026-11-19" },
  { id: "dashboard", name: "dashboard.png", type: "file", size: 960_000, modified: "2026-11-10", url: img(160, 220) },
  { id: "invoices", name: "invoices-2026.csv", type: "file", size: 18_300, modified: "2026-11-01" },
];

export default function FileExplorerDemo() {
  return (
    <FileExplorer
      className="max-w-5xl"
      defaultNodes={nodes}
      onOpen={(n) => toast(`Opening ${n.name}`, { description: "Example only" })}
      onMove={(ids, target) => toast(`Moved ${ids.length} item${ids.length === 1 ? "" : "s"}`, { description: target ? `Into ${target}` : "Into My files" })}
      onDelete={(ids) => toast(`Deleted ${ids.length} item${ids.length === 1 ? "" : "s"}`)}
      onDownload={(files) => toast(`Downloading ${files.length} file${files.length === 1 ? "" : "s"}`, { description: "Example only" })}
    />
  );
}
