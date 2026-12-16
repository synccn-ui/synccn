"use client";

import { useState } from "react";
import { Button } from "@/registry/ui/button";
import { TopLoader, topLoader } from "@/registry/ui/top-loader";

const pages = ["Dashboard", "Invoices", "Customers", "Settings"];
const wait = (ms: number, fail = false) => new Promise<void>((res, rej) => setTimeout(() => (fail ? rej(new Error("Network error")) : res()), ms));

export default function TopLoaderDemo() {
  const [page, setPage] = useState("Dashboard");
  const [message, setMessage] = useState("");

  const navigate = async (to: string, ms: number, fail = false) => {
    setMessage("");
    try {
      await topLoader.wrap(wait(ms, fail));
      setPage(to);
    } catch {
      setMessage(`Couldn't load ${to}. Check your connection and try again.`);
    }
  };

  return (
    <div className="relative w-full max-w-md overflow-hidden rounded-xl border bg-card">
      <TopLoader position="absolute" showSpinner />
      <div className="flex items-center gap-2 border-b px-4 py-3 text-sm">
        <span className="size-2.5 rounded-full bg-muted-foreground/30" />
        <span className="font-medium">{page}</span>
      </div>
      <div className="grid gap-3 p-4">
        <p className="text-sm text-muted-foreground">Fast loads finish before the delay, so the bar never flashes.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => navigate(pages[(pages.indexOf(page) + 1) % pages.length], 120)}>
            Fast (120 ms)
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate(pages[(pages.indexOf(page) + 1) % pages.length], 2500)}>
            Slow (2.5 s)
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate("Reports", 1500, true)}>
            Failing
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              topLoader.wrap(wait(1200));
              topLoader.wrap(wait(3000));
            }}
          >
            Two at once
          </Button>
        </div>
        {message && (
          <p role="alert" className="text-[13px] text-destructive">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
