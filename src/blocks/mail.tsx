"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import { Archive, ArrowLeft, File, Inbox, MailOpen, PenSquare, Reply, Search, Send, Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/registry/ui/avatar";
import { Badge, type BadgeVariant } from "@/registry/ui/badge";
import { Button } from "@/registry/ui/button";
import { Textarea } from "@/registry/ui/textarea";
import { toast } from "@/registry/ui/toast";
import { Tooltip } from "@/registry/ui/tooltip";

type Folder = "inbox" | "starred" | "sent" | "drafts" | "archive" | "trash";
interface Mail {
  id: string;
  from: string;
  email: string;
  subject: string;
  body: string;
  time: string;
  folder: Folder;
  unread?: boolean;
  starred?: boolean;
  labels?: string[];
}

const LABELS: Record<string, BadgeVariant> = { work: "soft", billing: "warning", alerts: "destructive", product: "success" };
const FOLDERS: { id: Folder; label: string; icon: React.ElementType }[] = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "starred", label: "Starred", icon: Star },
  { id: "sent", label: "Sent", icon: Send },
  { id: "drafts", label: "Drafts", icon: File },
  { id: "archive", label: "Archive", icon: Archive },
  { id: "trash", label: "Trash", icon: Trash2 },
];

const START: Mail[] = [
  { id: "1", from: "Deploy bot", email: "deploys@example.com", subject: "Production deploy succeeded", time: "9:41 AM", folder: "inbox", unread: true, labels: ["alerts"], body: "web@4f2c1a is live on production.\n\nBuild took 48s, 312 pages were prerendered and all checks passed. The previous deployment stays available for instant rollback for 24 hours." },
  { id: "2", from: "synccn", email: "synccn@example.com", subject: "Design review notes for the new settings page", time: "8:15 AM", folder: "inbox", unread: true, starred: true, labels: ["work"], body: "Thanks for the walkthrough earlier.\n\nThree things before we ship: the danger zone needs the type-to-confirm dialog, the theme picker should preview on hover, and the save bar should stay visible while there are unsaved changes.\n\nI've left comments on each frame." },
  { id: "3", from: "Billing", email: "billing@example.com", subject: "Your invoice for November", time: "Yesterday", folder: "inbox", labels: ["billing"], body: "Your invoice for November is ready. This is an example email, not a real invoice.\n\nYou can download it from the billing page at any time." },
  { id: "4", from: "Security", email: "security@example.com", subject: "New sign-in from Chrome on macOS", time: "Yesterday", folder: "inbox", labels: ["alerts"], body: "We noticed a new sign-in to your account.\n\nIf this was you, there's nothing to do. If not, reset your password and review your active sessions." },
  { id: "5", from: "Product updates", email: "updates@example.com", subject: "43 new components, 4 new blocks", time: "Mon", folder: "inbox", labels: ["product"], body: "This release adds a cron builder, code editor, voice input, scratch cards, stories and a lot more.\n\nRun synccn update to pull them in." },
  { id: "6", from: "Status page", email: "status@example.com", subject: "Resolved: elevated API latency", time: "Sun", folder: "inbox", body: "Between 14:02 and 14:31 UTC some API requests were slower than usual. The cause was a misconfigured cache and it has been fixed." },
  { id: "7", from: "synccn", email: "synccn@example.com", subject: "Re: Launch checklist", time: "Fri", folder: "sent", body: "Docs, changelog and the announcement post are done. Waiting on the final screenshots." },
  { id: "8", from: "synccn", email: "synccn@example.com", subject: "Ideas for the next release", time: "Thu", folder: "drafts", body: "- Saved views for the data table\n- A calendar block\n- Better mobile nav" },
];

/** An email client: folders, a searchable list with unread and labels, a reading pane with reply, and archive, delete, star and mark-unread. */
export default function MailBlock() {
  const [mails, setMails] = useState(START);
  const [folder, setFolder] = useState<Folder>("inbox");
  const [openId, setOpenId] = useState<string | null>("2");
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState("");

  const inFolder = (m: Mail, f: Folder) => (f === "starred" ? m.starred && m.folder !== "trash" : m.folder === f);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mails.filter((m) => inFolder(m, folder) && (!q || `${m.from} ${m.subject} ${m.body}`.toLowerCase().includes(q)));
  }, [mails, folder, query]);
  const open = mails.find((m) => m.id === openId && inFolder(m, folder)) ?? null;
  const patch = (id: string, p: Partial<Mail>) => setMails((ms) => ms.map((m) => (m.id === id ? { ...m, ...p } : m)));
  const move = (m: Mail, to: Folder, msg: string) => {
    const prev = m.folder;
    patch(m.id, { folder: to });
    setOpenId(null);
    toast(msg, { action: { label: "Undo", onClick: () => patch(m.id, { folder: prev }) } });
  };
  const select = (m: Mail) => {
    setOpenId(m.id);
    if (m.unread) patch(m.id, { unread: false });
    setReply("");
  };

  return (
    <div className="flex h-[640px] w-full overflow-hidden rounded-2xl border bg-background text-foreground">
      <aside className="hidden w-52 shrink-0 flex-col gap-1 border-r bg-muted/30 p-3 md:flex" aria-label="Folders">
        <Button className="mb-2 w-full" onClick={() => toast("Compose isn't part of this example")}>
          <PenSquare /> Compose
        </Button>
        {FOLDERS.map((f) => {
          const unread = mails.filter((m) => inFolder(m, f.id) && m.unread).length;
          return (
            <button
              key={f.id}
              type="button"
              aria-current={folder === f.id ? "page" : undefined}
              onClick={() => (setFolder(f.id), setOpenId(null))}
              className={cn("flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors", folder === f.id ? "bg-accent font-medium" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}
            >
              <f.icon className="size-4" />
              <span className="flex-1 text-left">{f.label}</span>
              {unread > 0 && <span className="text-xs tabular-nums">{unread}</span>}
            </button>
          );
        })}
      </aside>

      <section className={cn("flex w-full min-w-0 flex-col border-r lg:w-[22rem] lg:shrink-0", open && "hidden lg:flex")} aria-label={`${folder} messages`}>
        <div className="grid gap-2 border-b p-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold capitalize">{folder}</h2>
            <select value={folder} onChange={(e) => (setFolder(e.target.value as Folder), setOpenId(null))} aria-label="Folder" className="h-8 rounded-md border bg-background px-2 text-sm md:hidden">
              {FOLDERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex h-9 items-center gap-2 rounded-lg border bg-background px-2.5 focus-within:ring-3 focus-within:ring-ring/20">
            <Search className="size-4 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search mail" aria-label="Search mail" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
          </label>
        </div>
        <ul className="flex-1 overflow-y-auto">
          {list.length === 0 && <li className="p-8 text-center text-sm text-muted-foreground">{query ? "No messages match" : "Nothing here"}</li>}
          {list.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => select(m)} aria-current={openId === m.id || undefined} className={cn("grid w-full gap-1 border-b px-4 py-3 text-left transition-colors", openId === m.id ? "bg-accent" : "hover:bg-accent/50")}>
                <span className="flex items-center gap-2">
                  {m.unread && <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                  <span className={cn("flex-1 truncate text-sm", m.unread ? "font-semibold" : "font-medium")}>{m.from}</span>
                  {m.starred && <Star className="size-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Starred" />}
                  <span className="shrink-0 text-xs text-muted-foreground">{m.time}</span>
                </span>
                <span className={cn("truncate text-[13px]", m.unread && "font-medium")}>{m.subject}</span>
                <span className="line-clamp-1 text-xs text-muted-foreground">{m.body.split("\n")[0]}</span>
                {m.labels && (
                  <span className="flex gap-1">
                    {m.labels.map((l) => (
                      <Badge key={l} variant={LABELS[l]} className="h-5 px-1.5 text-[10px]">
                        {l}
                      </Badge>
                    ))}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className={cn("min-w-0 flex-1 flex-col", open ? "flex" : "hidden lg:flex")} aria-label="Message">
        {open ? (
          <>
            <div className="flex items-center gap-1 border-b px-3 py-2">
              <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="Back to list" onClick={() => setOpenId(null)}>
                <ArrowLeft />
              </Button>
              <Tooltip content="Archive">
                <Button variant="ghost" size="icon-sm" aria-label="Archive" onClick={() => move(open, "archive", "Archived")}>
                  <Archive />
                </Button>
              </Tooltip>
              <Tooltip content="Delete">
                <Button variant="ghost" size="icon-sm" aria-label="Delete" onClick={() => move(open, "trash", "Moved to trash")}>
                  <Trash2 />
                </Button>
              </Tooltip>
              <Tooltip content="Mark as unread">
                <Button variant="ghost" size="icon-sm" aria-label="Mark as unread" onClick={() => (patch(open.id, { unread: true }), setOpenId(null))}>
                  <MailOpen />
                </Button>
              </Tooltip>
              <Tooltip content={open.starred ? "Unstar" : "Star"}>
                <Button variant="ghost" size="icon-sm" aria-label={open.starred ? "Unstar" : "Star"} aria-pressed={!!open.starred} onClick={() => patch(open.id, { starred: !open.starred })} className="ml-auto">
                  <Star className={cn(open.starred && "fill-amber-400 text-amber-400")} />
                </Button>
              </Tooltip>
            </div>
            <article className="flex-1 overflow-y-auto p-5">
              <h2 className="text-xl font-semibold tracking-tight">{open.subject}</h2>
              <div className="mt-4 flex items-center gap-3">
                <Avatar name={open.from} />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="text-sm font-medium">{open.from}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {open.email} to synccn@example.com
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">{open.time}</span>
              </div>
              <div className="mt-6 grid gap-3 text-sm leading-relaxed">
                {open.body.split("\n\n").map((p, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {p}
                  </p>
                ))}
              </div>
            </article>
            <form
              className="grid gap-2 border-t p-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!reply.trim()) return;
                toast.success("Reply sent", { description: "In this example nothing is actually sent." });
                setReply("");
              }}
            >
              <Textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} placeholder={`Reply to ${open.from}…`} aria-label="Reply" />
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={!reply.trim()}>
                  <Reply /> Send reply
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="grid flex-1 place-items-center text-sm text-muted-foreground">Select a message to read it</div>
        )}
      </section>
    </div>
  );
}
