"use client";

import { useRef } from "react";
import { ArrowLeft, Bookmark, Clock, Link2 } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { Avatar } from "@/registry/ui/avatar";
import { Badge } from "@/registry/ui/badge";
import { TableOfContents } from "@/registry/ui/nav-extras";
import { Pager } from "@/registry/ui/pager";
import { Reactions } from "@/registry/ui/reactions";
import { toast } from "@/registry/ui/toast";

const TOC = [
  { id: "bl-why", label: "Why copy, not install" },
  { id: "bl-updates", label: "Updates without overwrites" },
  { id: "bl-merge", label: "How the merge works", level: 2 as const },
  { id: "bl-next", label: "What's next" },
];

/** A blog post or docs article: cover, byline, reading time, sticky table of contents, rich body, reactions and previous/next links. */
export default function BlogArticleBlock() {
  const body = useRef<HTMLElement>(null);
  return (
    <div className="w-full rounded-2xl border bg-background px-5 py-8 text-foreground sm:px-10">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1fr_13rem]">
        <article ref={body} className="min-w-0">
          <a href="#" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> All posts
          </a>
          <header className="mt-6 grid gap-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="soft">Engineering</Badge>
              <Badge variant="outline">Example post</Badge>
            </div>
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Components you own, and updates that don't overwrite your work</h2>
            <p className="text-lg text-muted-foreground text-balance">Why synccn copies source into your project, and how it still ships fixes without stomping on your changes.</p>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Avatar name="synccn" size="sm" />
              <span className="font-medium">synccn</span>
              <span className="text-muted-foreground">Nov 26, 2026</span>
              <span className="flex items-center gap-1 text-muted-foreground">
                <Clock className="size-3.5" /> 6 min read
              </span>
              <span className="ml-auto flex gap-1">
                <button type="button" aria-label="Copy link" onClick={() => (copyText("https://synccn.com/blog/example"), toast("Link copied"))} className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
                  <Link2 className="size-4" />
                </button>
                <button type="button" aria-label="Save" onClick={() => toast("Saved for later")} className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
                  <Bookmark className="size-4" />
                </button>
              </span>
            </div>
          </header>
          <div
            className="mt-8 aspect-[2/1] overflow-hidden rounded-2xl"
            style={{ background: "radial-gradient(100% 100% at 0% 0%, oklch(0.7 0.15 265), transparent 60%), radial-gradient(100% 100% at 100% 100%, oklch(0.7 0.15 165), transparent 60%), oklch(0.3 0.05 265)" }}
            role="img"
            aria-label="Abstract cover image"
          />
          <div className="mt-8 grid gap-5 text-[15px] leading-7 [&_h2]:mt-6 [&_h2]:scroll-mt-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h3]:mt-2 [&_h3]:scroll-mt-6 [&_h3]:text-lg [&_h3]:font-semibold">
            <p>Most component libraries ship as a package. You install it, import from it, and hope its defaults match your design. When they don't, you fight the abstraction with overrides.</p>
            <h2 id="bl-why">Why copy, not install</h2>
            <p>
              synccn puts each component's source in your repo. It's plain React and Tailwind, so you can read it, change it, and delete what you don't need. There's no version to pin and no breaking upgrade waiting for you.
            </p>
            <blockquote className="border-l-2 border-primary pl-4 text-muted-foreground">The best component library is the one you'd have written yourself, if you'd had the time.</blockquote>
            <h2 id="bl-updates">Updates without overwrites</h2>
            <p>The usual catch with copied code is that you stop getting fixes. synccn keeps a record of what it gave you, so it can tell your edits apart from ours.</p>
            <h3 id="bl-merge">How the merge works</h3>
            <pre className="overflow-x-auto rounded-xl bg-muted p-4 font-mono text-[13px] leading-6">
              {`$ npx synccn update button
  ✓ 1 upstream fix (focus ring in Safari)
  ✓ kept your 2 changes
  ✓ no conflicts`}
            </pre>
            <p>It's a three-way merge, the same idea git uses: the original, your version and ours. Where both changed the same line you see a conflict and choose.</p>
            <h2 id="bl-next">What's next</h2>
            <p>Vue and Svelte versions are in progress, along with a Figma kit that stays in sync with the code.</p>
          </div>
          <div className="mt-8 flex items-center justify-between border-t pt-5">
            <Reactions defaultValue={{ "👍": 48, "🔥": 21, "🎉": 9 }} />
          </div>
          <Pager className="mt-6" prev={{ title: "Theming with CSS variables", href: "#" }} next={{ title: "Building agent UIs", href: "#" }} />
        </article>
        <aside className="hidden lg:block">
          <div className="sticky top-6 grid gap-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">On this page</p>
            <TableOfContents items={TOC} root={body} />
          </div>
        </aside>
      </div>
    </div>
  );
}
