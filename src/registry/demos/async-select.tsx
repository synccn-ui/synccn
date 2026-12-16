"use client";

import { useState } from "react";
import { AsyncSelect, type AsyncSelectOption } from "@/registry/ui/async-select";

const USERS = [
  { login: "torvalds", name: "Linus Torvalds", org: "Linux Foundation" },
  { login: "gaearon", name: "Dan Abramov", org: "Bluesky" },
  { login: "sindresorhus", name: "Sindre Sorhus", org: "Open source" },
  { login: "yyx990803", name: "Evan You", org: "VoidZero" },
  { login: "tj", name: "TJ Holowaychuk", org: "Apex" },
  { login: "addyosmani", name: "Addy Osmani", org: "Google" },
  { login: "kentcdodds", name: "Kent C. Dodds", org: "Epic Web" },
  { login: "rauchg", name: "Guillermo Rauch", org: "Vercel" },
  { login: "leerob", name: "Lee Robinson", org: "Cursor" },
  { login: "shadcn", name: "shadcn", org: "Vercel" },
  { login: "tannerlinsley", name: "Tanner Linsley", org: "TanStack" },
  { login: "mjackson", name: "Michael Jackson", org: "Shopify" },
  { login: "ryanflorence", name: "Ryan Florence", org: "Shopify" },
  { login: "developit", name: "Jason Miller", org: "Google" },
  { login: "antfu", name: "Anthony Fu", org: "NuxtLabs" },
];

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(new DOMException("Aborted", "AbortError"))));
  });

const avatar = (login: string) => (
  <span className="grid size-6 place-items-center rounded-full bg-muted text-[10px] font-semibold uppercase text-muted-foreground">
    {login.slice(0, 2)}
  </span>
);

const toOption = (u: (typeof USERS)[number]): AsyncSelectOption => ({
  value: u.login,
  label: u.name,
  description: `@${u.login}`,
  icon: avatar(u.login),
  group: u.org === "Vercel" || u.org === "Google" || u.org === "Shopify" ? u.org : "Everyone else",
});

/** Pretends to be GET /search/users?q= with 400–900ms of latency. */
async function searchUsers(query: string, { signal }: { signal: AbortSignal }) {
  await wait(400 + Math.random() * 500, signal);
  if (query.toLowerCase() === "error") throw new Error("Rate limited");
  const q = query.toLowerCase();
  return USERS.filter((u) => u.login.includes(q) || u.name.toLowerCase().includes(q)).map(toOption);
}

const TAGS = [
  "bug",
  "enhancement",
  "documentation",
  "good first issue",
  "help wanted",
  "performance",
  "accessibility",
  "security",
  "breaking change",
  "dependencies",
];

async function searchTags(query: string, { signal }: { signal: AbortSignal }) {
  await wait(250, signal);
  return TAGS.filter((t) => t.includes(query.toLowerCase())).map((t) => ({ value: t, label: t }));
}

export default function AsyncSelectDemo() {
  const [reviewer, setReviewer] = useState<AsyncSelectOption | null>(null);
  const [labels, setLabels] = useState<AsyncSelectOption[]>([{ value: "bug", label: "bug" }]);
  return (
    <div className="grid w-full max-w-sm gap-6">
      <div className="grid gap-2">
        <label htmlFor="reviewer" className="text-sm font-medium leading-none">
          Reviewer
        </label>
        <AsyncSelect
          id="reviewer"
          loadOptions={searchUsers}
          defaultOptions={USERS.slice(0, 4).map(toOption)}
          value={reviewer}
          onValueChange={setReviewer}
          placeholder="Search GitHub users…"
          empty="No users found. Type “error” to see a failed request."
        />
        <p className="text-[13px] text-muted-foreground">
          {reviewer ? `Requested review from @${reviewer.value}` : "Results are cached per query."}
        </p>
      </div>
      <div className="grid gap-2">
        <label htmlFor="labels" className="text-sm font-medium leading-none">
          Labels
        </label>
        <AsyncSelect
          id="labels"
          multiple
          creatable
          max={5}
          loadOptions={searchTags}
          defaultOptions
          value={labels}
          onValueChange={setLabels}
          onCreate={(text) => ({ value: text.toLowerCase(), label: text.toLowerCase() })}
          placeholder="Add labels…"
        />
      </div>
    </div>
  );
}
