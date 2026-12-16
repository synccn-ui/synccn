"use client";

import { useState } from "react";
import { ArrowRight, Blocks, Check, Keyboard, Menu, Moon, Palette, RefreshCw, ShieldCheck, Sparkles, Star, X } from "lucide-react";
import { Accordion } from "@/registry/ui/accordion";
import { BackgroundBeams } from "@/registry/ui/background-beams";
import { Badge } from "@/registry/ui/badge";
import { BrowserMockup } from "@/registry/ui/mockups";
import { Button } from "@/registry/ui/button";
import { CopyButton } from "@/registry/ui/copy-button";
import { Input } from "@/registry/ui/input";
import { InteractiveHoverButton } from "@/registry/ui/interactive-hover-button";
import { toast } from "@/registry/ui/toast";

const NAV = ["Components", "Blocks", "Themes", "Docs"];
const FEATURES = [
  { icon: Blocks, title: "Copy, don't install", text: "Components land in your project as source files you can read and change." },
  { icon: RefreshCw, title: "Updates that merge", text: "Pull upstream fixes and keep your edits. You see the diff before anything changes." },
  { icon: Palette, title: "Themes in one file", text: "Brand colour, base and radius as CSS variables. Light and dark come free." },
  { icon: Keyboard, title: "Keyboard first", text: "Every overlay traps focus, every list has arrow keys, every action has a shortcut." },
  { icon: ShieldCheck, title: "Accessible by default", text: "Labels, roles and live regions are built in and tested, not left to you." },
  { icon: Moon, title: "Server rendered", text: "No layout shift and no hydration warnings. Animations wait for the browser." },
];
const STATS = [
  ["270+", "components"],
  ["16", "full-page blocks"],
  ["100%", "TypeScript"],
  ["MIT", "licensed"],
];
const FAQ = [
  { value: "a", title: "Is this a package I install?", content: "No. The CLI copies each component's source into your project, so it's your code from then on. Nothing to upgrade unless you want to." },
  { value: "b", title: "Does it work with shadcn/ui?", content: "Yes. It uses the same conventions and the shadcn CLI can install from the synccn registry directly." },
  { value: "c", title: "What about updates?", content: "Run synccn update. It shows what changed upstream and merges it with your edits, the way git does." },
  { value: "d", title: "Can I use it commercially?", content: "Yes, it's MIT licensed. Use it in client work, products and anything else." },
];

/** A marketing page: header, hero with a product shot, features, stats, FAQ, call to action and footer. */
export default function LandingBlock() {
  const [menu, setMenu] = useState(false);
  const [email, setEmail] = useState("");
  return (
    <div className="w-full overflow-hidden rounded-2xl border bg-background text-foreground">
      <header className="relative z-20 flex h-16 items-center gap-6 border-b px-5 sm:px-8">
        <a href="#" className="flex items-center gap-2 font-semibold">
          <span className="grid size-7 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">s</span>
          synccn
        </a>
        <nav aria-label="Main" className="hidden gap-5 text-sm text-muted-foreground md:flex">
          {NAV.map((n) => (
            <a key={n} href="#" className="transition-colors hover:text-foreground">
              {n}
            </a>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          <Button variant="ghost" size="sm">
            <Star /> Star on GitHub
          </Button>
          <Button size="sm">Get started</Button>
        </div>
        <button type="button" className="ml-auto grid size-9 place-items-center rounded-lg hover:bg-accent md:hidden" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          {menu ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        {menu && (
          <nav aria-label="Mobile" className="absolute inset-x-0 top-full grid animate-in gap-1 border-b bg-background p-3 shadow-lg md:hidden">
            {NAV.map((n) => (
              <a key={n} href="#" className="rounded-lg px-3 py-2 text-sm hover:bg-accent">
                {n}
              </a>
            ))}
            <Button className="mt-1">Get started</Button>
          </nav>
        )}
      </header>

      <section className="relative px-5 pb-12 pt-16 text-center sm:px-8 sm:pt-24">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-80 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--primary)_18%,transparent),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-3xl justify-items-center gap-6">
          <Badge variant="soft" className="gap-1.5">
            <Sparkles className="size-3" /> 43 new components this week
          </Badge>
          <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">Components you own, kept in sync</h2>
          <p className="max-w-xl text-base text-muted-foreground text-balance sm:text-lg">Accessible React components you copy into your app, change freely, and still update when we ship a fix.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <InteractiveHoverButton>Browse components</InteractiveHoverButton>
            <div className="flex h-11 items-center gap-2 rounded-full border bg-card pl-4 pr-1.5 font-mono text-[13px]">
              <span className="text-muted-foreground">$</span> npx synccn init
              <CopyButton value="npx synccn init" className="size-8 rounded-full" />
            </div>
          </div>
        </div>
        <div className="relative mx-auto mt-14 max-w-5xl">
          <BrowserMockup url="app.example.com/dashboard" className="shadow-2xl">
            <div className="grid aspect-[16/9] grid-cols-[18%_1fr] gap-3 bg-muted/40 p-3 text-left" aria-hidden>
              <div className="grid content-start gap-2 rounded-xl bg-card p-3">
                {[80, 64, 72, 56, 68].map((w, i) => (
                  <span key={i} className="h-2.5 rounded bg-foreground/10" style={{ width: `${w}%` }} />
                ))}
              </div>
              <div className="grid grid-rows-[auto_1fr] gap-3">
                <div className="grid grid-cols-3 gap-3">
                  {["$48.2k", "2,340", "4.1%"].map((v) => (
                    <div key={v} className="rounded-xl bg-card p-3">
                      <span className="block h-2 w-1/2 rounded bg-foreground/10" />
                      <span className="mt-2 block text-sm font-semibold sm:text-xl">{v}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-end gap-1.5 rounded-xl bg-card p-3">
                  {[38, 52, 44, 61, 57, 70, 64, 78, 72, 86, 81, 92].map((v, i) => (
                    <span key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-primary/15 to-primary/60" style={{ height: `${v}%` }} />
                  ))}
                </div>
              </div>
            </div>
          </BrowserMockup>
        </div>
      </section>

      <section className="border-t px-5 py-16 sm:px-8" aria-labelledby="landing-features">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-medium text-primary">Why synccn</p>
          <h2 id="landing-features" className="mt-2 max-w-lg text-3xl font-semibold tracking-tight">Everything you'd build yourself, already built properly</h2>
          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="grid gap-2 bg-card p-6">
                <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                  <f.icon className="size-4" />
                </span>
                <h3 className="mt-2 font-medium">{f.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t px-5 py-12 sm:px-8" aria-label="By the numbers">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-8 text-center lg:grid-cols-4">
          {STATS.map(([v, l]) => (
            <div key={l} className="grid gap-1">
              <dt className="order-2 text-sm text-muted-foreground">{l}</dt>
              <dd className="text-4xl font-semibold tracking-tight tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-t px-5 py-16 sm:px-8" aria-labelledby="landing-faq">
        <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 id="landing-faq" className="text-3xl font-semibold tracking-tight">Questions</h2>
            <p className="mt-2 text-sm text-muted-foreground">Can't find the answer? Ask in the discussions on GitHub.</p>
          </div>
          <Accordion items={FAQ} />
        </div>
      </section>

      <section className="px-5 pb-16 sm:px-8">
        <BackgroundBeams className="mx-auto grid max-w-5xl justify-items-center gap-5 rounded-3xl bg-[oklch(0.17_0.01_265)] px-6 py-14 text-center text-white">
          <h2 className="text-3xl font-semibold tracking-tight">Get release notes in your inbox</h2>
          <p className="max-w-md text-sm text-white/65">One short email when something ships. No spam, unsubscribe any time.</p>
          <form
            className="flex w-full max-w-sm gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              toast.success("You're on the list", { description: `We'll write to ${email}` });
              setEmail("");
            }}
          >
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="synccn@example.com" aria-label="Email" className="border-white/15 bg-white/10 text-white placeholder:text-white/40" />
            <Button type="submit" className="shrink-0 bg-white text-black hover:bg-white/90">
              Subscribe <ArrowRight />
            </Button>
          </form>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-white/55">
            {["Free forever", "MIT licensed", "Works with shadcn"].map((t) => (
              <li key={t} className="flex items-center gap-1">
                <Check className="size-3" /> {t}
              </li>
            ))}
          </ul>
        </BackgroundBeams>
      </section>

      <footer className="border-t px-5 py-10 sm:px-8">
        <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="grid content-start gap-2">
            <span className="flex items-center gap-2 font-semibold">
              <span className="grid size-6 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">s</span>
              synccn
            </span>
            <p className="text-sm text-muted-foreground">Components you own, kept in sync.</p>
          </div>
          {[
            ["Product", ["Components", "Blocks", "Themes", "Changelog"]],
            ["Docs", ["Introduction", "Installation", "CLI", "Accessibility"]],
            ["Community", ["GitHub", "Discussions", "X"]],
          ].map(([h, links]) => (
            <nav key={h as string} aria-label={h as string} className="grid content-start gap-2 text-sm">
              <p className="font-medium">{h}</p>
              {(links as string[]).map((l) => (
                <a key={l} href="#" className="text-muted-foreground hover:text-foreground">
                  {l}
                </a>
              ))}
            </nav>
          ))}
        </div>
        <p className="mx-auto mt-10 max-w-5xl text-xs text-muted-foreground">© synccn</p>
      </footer>
    </div>
  );
}
