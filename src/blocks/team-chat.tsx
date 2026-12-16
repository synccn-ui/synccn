"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { AtSign, Bell, Hash, Lock, Menu, Paperclip, Plus, Search, SendHorizontal, Smile, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/registry/ui/avatar";
import { Reactions } from "@/registry/ui/reactions";
import { TypingIndicator } from "@/registry/ui/typing-indicator";

interface Msg {
  id: string;
  author: string;
  time: string;
  text: React.ReactNode;
  reactions?: Record<string, number>;
  bot?: boolean;
}
const CHANNELS = [
  { id: "general", name: "general", unread: 0 },
  { id: "design", name: "design", unread: 3 },
  { id: "launch", name: "launch", unread: 12, mention: true },
  { id: "random", name: "random", unread: 0 },
  { id: "leads", name: "leads", unread: 0, private: true },
];
const START: Record<string, Msg[]> = {
  launch: [
    { id: "1", author: "synccn", time: "9:12 AM", text: "Morning! Release checklist for today is pinned. Docs and changelog are done ✅" },
    { id: "2", author: "Deploy bot", bot: true, time: "9:40 AM", text: <span>Preview for <code className="rounded bg-muted px-1 font-mono text-[12px]">v2.4.0</code> is ready. 214 checks passed.</span> },
    { id: "3", author: "You", time: "9:43 AM", text: "Looks great on mobile. One typo on the pricing page, fixing now.", reactions: { "👍": 2 } },
    { id: "4", author: "synccn", time: "9:51 AM", text: "Shipping at 11. @You can you post the announcement when it's live?", reactions: { "🚀": 3, "🎉": 1 } },
  ],
};

/** A Slack-style team chat: channels with unread counts, a message list with reactions, a typing indicator and a composer. */
export default function TeamChatBlock() {
  const [channel, setChannel] = useState("launch");
  const [msgs, setMsgs] = useState(START);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [nav, setNav] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const shown = msgs[channel] ?? [];
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [shown.length, typing, channel]);

  const send = () => {
    if (!text.trim()) return;
    const t = text.trim();
    setMsgs((m) => ({ ...m, [channel]: [...(m[channel] ?? []), { id: String(Date.now()), author: "You", time: "now", text: t }] }));
    setText("");
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMsgs((m) => ({ ...m, [channel]: [...(m[channel] ?? []), { id: String(Date.now() + 1), author: "synccn", time: "now", text: "Got it, thanks! 🙌" }] }));
    }, 1600);
  };

  const sidebar = (
    <nav aria-label="Channels" className="flex h-full flex-col gap-4 bg-[oklch(0.25_0.04_290)] p-3 text-white/80 dark:bg-[oklch(0.2_0.03_290)]">
      <div className="flex items-center justify-between px-1.5 pt-1">
        <span className="font-semibold text-white">synccn</span>
        <button type="button" aria-label="New message" className="grid size-7 place-items-center rounded-md bg-white/10 hover:bg-white/20">
          <Plus className="size-4" />
        </button>
      </div>
      <div className="grid gap-0.5 text-sm">
        <p className="px-2 pb-1 text-xs font-medium text-white/50">Channels</p>
        {CHANNELS.map((c) => (
          <button key={c.id} type="button" aria-current={channel === c.id ? "page" : undefined} onClick={() => (setChannel(c.id), setNav(false))} className={cn("flex h-8 items-center gap-2 rounded-md px-2 text-left", channel === c.id ? "bg-white/20 text-white" : "hover:bg-white/10", c.unread && channel !== c.id && "font-semibold text-white")}>
            {c.private ? <Lock className="size-3.5 opacity-70" /> : <Hash className="size-3.5 opacity-70" />}
            <span className="flex-1 truncate">{c.name}</span>
            {c.unread > 0 && channel !== c.id && <span className={cn("rounded-full px-1.5 text-[10px] tabular-nums", c.mention ? "bg-destructive text-white" : "bg-white/20")}>{c.unread}</span>}
          </button>
        ))}
      </div>
      <div className="grid gap-0.5 text-sm">
        <p className="px-2 pb-1 text-xs font-medium text-white/50">Direct messages</p>
        {["synccn", "Deploy bot"].map((n) => (
          <span key={n} className="flex h-8 items-center gap-2 rounded-md px-2">
            <span className="relative">
              <Avatar name={n} size="xs" />
              <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full border border-[oklch(0.25_0.04_290)] bg-success" />
            </span>
            {n}
          </span>
        ))}
      </div>
    </nav>
  );

  return (
    <div className="relative flex h-[620px] w-full overflow-hidden rounded-2xl border bg-background text-foreground">
      <div className="hidden w-60 shrink-0 md:block">{sidebar}</div>
      {nav && (
        <div className="absolute inset-0 z-20 flex md:hidden">
          <div className="w-64 animate-in">{sidebar}</div>
          <button type="button" aria-label="Close channels" className="flex-1 bg-black/40" onClick={() => setNav(false)} />
        </div>
      )}
      <section className="flex min-w-0 flex-1 flex-col" aria-label={`#${channel}`}>
        <header className="flex items-center gap-2 border-b px-4 py-2.5">
          <button type="button" aria-label="Channels" className="grid size-8 place-items-center rounded-md hover:bg-accent md:hidden" onClick={() => setNav(true)}>
            {nav ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
          <h2 className="flex items-center gap-1 font-semibold">
            <Hash className="size-4 text-muted-foreground" />
            {channel}
          </h2>
          <span className="hidden truncate text-sm text-muted-foreground sm:inline">· Shipping v2.4 today</span>
          <span className="ml-auto flex gap-1">
            <button type="button" aria-label="Search" className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent">
              <Search className="size-4" />
            </button>
            <button type="button" aria-label="Notifications" className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent">
              <Bell className="size-4" />
            </button>
          </span>
        </header>
        <div ref={list} className="flex-1 overflow-y-auto px-4 py-4" aria-live="polite">
          {shown.length === 0 && <p className="grid h-full place-items-center text-sm text-muted-foreground">This is the start of #{channel}</p>}
          <ul className="grid gap-4">
            {shown.map((m) => (
              <li key={m.id} className="group flex gap-3">
                <Avatar name={m.author} size="sm" className={cn(m.bot && "rounded-md")} />
                <div className="grid min-w-0 flex-1 gap-1">
                  <p className="flex items-baseline gap-2 text-sm">
                    <span className="font-semibold">{m.author}</span>
                    {m.bot && <span className="rounded bg-muted px-1 text-[10px] font-medium text-muted-foreground">BOT</span>}
                    <span className="text-xs text-muted-foreground">{m.time}</span>
                  </p>
                  <div className="text-sm leading-relaxed">{m.text}</div>
                  {m.reactions && <Reactions defaultValue={m.reactions} />}
                </div>
              </li>
            ))}
          </ul>
          {typing && <TypingIndicator variant="inline" names={["synccn"]} className="mt-3" />}
        </div>
        <form
          className="m-3 mt-0 grid rounded-xl border focus-within:ring-3 focus-within:ring-ring/20"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())}
            rows={2}
            placeholder={`Message #${channel}`}
            aria-label={`Message #${channel}`}
            className="resize-none bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground"
          />
          <div className="flex items-center gap-0.5 px-2 pb-2 text-muted-foreground">
            {[Paperclip, AtSign, Smile].map((I, i) => (
              <button key={i} type="button" aria-label={["Attach", "Mention", "Emoji"][i]} className="grid size-7 place-items-center rounded-md hover:bg-accent hover:text-foreground">
                <I className="size-4" />
              </button>
            ))}
            <button type="submit" aria-label="Send" disabled={!text.trim()} className="ml-auto grid size-8 place-items-center rounded-md bg-primary text-primary-foreground disabled:bg-muted disabled:text-muted-foreground">
              <SendHorizontal className="size-4" />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
