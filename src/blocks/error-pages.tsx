"use client";

import { useState } from "react";
import { ArrowLeft, Home, LifeBuoy, RotateCw, Search, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";
import { GlitchText } from "@/registry/ui/glitch-text";
import { SegmentedControl } from "@/registry/ui/segmented-control";

/** Error pages in one place: 404 with search and links, 500 with retry and support, and a maintenance page with progress. */
export default function ErrorPagesBlock() {
  const [page, setPage] = useState("404");
  return (
    <div className="grid w-full gap-4">
      <SegmentedControl size="sm" aria-label="Page" value={page} onValueChange={setPage} className="justify-self-center" options={[{ value: "404", label: "404" }, { value: "500", label: "500" }, { value: "maintenance", label: "Maintenance" }]} />
      <div className="relative grid min-h-[480px] place-items-center overflow-hidden rounded-2xl border bg-background px-6 py-14 text-center text-foreground">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)] opacity-60" />
        {page === "404" && (
          <div key="404" className="relative grid max-w-md animate-in justify-items-center gap-4">
            <GlitchText as="p" className="text-8xl font-black tracking-tighter">
              404
            </GlitchText>
            <h2 className="text-2xl font-semibold tracking-tight">This page doesn't exist</h2>
            <p className="text-muted-foreground">It may have moved, or the link has a typo. Try searching, or head back home.</p>
            <form className="flex w-full max-w-sm items-center gap-2 rounded-xl border bg-card px-3 focus-within:ring-3 focus-within:ring-ring/20" onSubmit={(e) => e.preventDefault()}>
              <Search className="size-4 text-muted-foreground" />
              <input placeholder="Search the docs" aria-label="Search the docs" className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </form>
            <div className="flex gap-2">
              <Button variant="outline">
                <ArrowLeft /> Go back
              </Button>
              <Button>
                <Home /> Home
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {["Components", "Blocks", "Docs", "Changelog"].map((l) => (
                <a key={l} href="#" className="hover:text-foreground hover:underline">
                  {l}
                </a>
              ))}
            </div>
          </div>
        )}
        {page === "500" && (
          <div key="500" className="relative grid max-w-md animate-in justify-items-center gap-4">
            <p className="text-8xl font-black tracking-tighter text-destructive">500</p>
            <h2 className="text-2xl font-semibold tracking-tight">Something went wrong on our end</h2>
            <p className="text-muted-foreground">It's not you. We've been notified and are looking into it. Trying again usually works.</p>
            <div className="flex gap-2">
              <Button onClick={() => setPage("500")}>
                <RotateCw /> Try again
              </Button>
              <Button variant="outline">
                <LifeBuoy /> Contact support
              </Button>
            </div>
            <p className="font-mono text-xs text-muted-foreground">Error ID: example-7f3a</p>
          </div>
        )}
        {page === "maintenance" && (
          <div key="m" className="relative grid max-w-md animate-in justify-items-center gap-4">
            <span className="grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Wrench className="size-7" />
            </span>
            <h2 className="text-2xl font-semibold tracking-tight">Back in about 20 minutes</h2>
            <p className="text-muted-foreground">We're upgrading the database to make things faster. Your data is safe and nothing is lost.</p>
            <div className="grid w-full max-w-xs gap-1.5">
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={65} aria-valuemin={0} aria-valuemax={100} aria-label="Maintenance progress">
                <div className={cn("h-full w-[65%] rounded-full bg-primary")} />
              </div>
              <p className="text-xs text-muted-foreground">65% done · follow along on the status page</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
