import { Suspense, createElement, lazy } from "react";

// Blocks load the first time they're shown.
const mods = import.meta.glob("./*.tsx");
const lazyBlock = (load) => {
  const Lazy = lazy(load);
  return function Block(props) {
    return createElement(Suspense, { fallback: createElement("div", { className: "h-96 w-full max-w-6xl animate-pulse rounded-2xl border bg-muted/30", "aria-label": "Loading block" }) }, createElement(Lazy, props));
  };
};
const raws = import.meta.glob("./*.tsx", { query: "?raw", import: "default" });
const rawsJs = import.meta.glob("../registry/__generated__/js/blocks/*.jsx", { query: "?raw", import: "default" });

const meta = [
  { slug: "analytics", name: "Analytics", description: "Traffic and conversion with period comparison, KPIs, channels, devices and a sortable top-pages table.", height: 1180 },
  { slug: "developer-platform", name: "Developer platform", description: "Deployments with an inspector, uptime, API keys created once and revocable, filterable logs and environment variables.", height: 1060 },
  { slug: "saas-admin", name: "Admin dashboard", description: "Members with filters, bulk role changes and invites, a permissions matrix, an activity log and organization settings.", height: 900 },
  { slug: "dashboard", name: "Dashboard", description: "Sidebar, KPI tiles, a sales chart with a range switch and recent orders.", height: 640 },
  { slug: "sign-in", name: "Sign in", description: "Social and password sign-in with validation, show-password and a brand panel.", height: 600 },
  { slug: "pricing", name: "Pricing", description: "Three tiers with a monthly or yearly switch and a highlighted plan.", height: 620 },
  { slug: "ai-chat", name: "AI chat", description: "Chat with model switching, reasoning, a tool call, streaming answers with sources, versions, ratings and a context meter.", height: 720 },
  { slug: "billing", name: "Billing", description: "Current plan, usage against limits, plan change with proration, card update, cancel with a grace period and invoices.", height: 960 },
  { slug: "project-management", name: "Project management", description: "Board, list and calendar views of the same tasks, a task inspector with mention comments and a new-task dialog.", height: 760 },
  { slug: "crm", name: "CRM", description: "Pipeline KPIs, a deals table with stage filters, a conversion funnel and a deal inspector with activity and notes.", height: 980 },
  { slug: "settings", name: "Settings", description: "Tabbed profile, notification and appearance settings with unsaved-changes state.", height: 620 },
  { slug: "team", name: "Team members", description: "Invite by email, change roles from a menu and remove with undo.", height: 520 },
  { slug: "agent-control", name: "Agent control center", description: "Stats, a task inbox, live agent cards, an approval waiting for you, a run trace and autonomy settings.", height: 980 },
  { slug: "mail", name: "Mail", description: "Folders, a searchable list with unread and labels, a reading pane with reply, and archive, delete, star and mark-unread.", height: 680 },
  { slug: "team-chat", name: "Team chat", description: "Channels with unread counts, a message list with reactions, a typing indicator and a composer.", height: 640 },
  { slug: "file-manager", name: "File manager", description: "Sidebar with storage, breadcrumbs, grid and list views, search, multi-select with bulk actions, upload and a details panel.", height: 700 },
  { slug: "landing", name: "Landing page", description: "Header, hero with a product shot, features, stats, FAQ, call to action and footer.", height: 1500 },
  { slug: "blog-article", name: "Blog article", description: "Cover, byline, reading time, sticky table of contents, rich body, reactions and previous/next links.", height: 1150 },
  { slug: "product-page", name: "Product page", description: "Zoomable gallery, colour and size pickers with stock, quantity, add to bag, delivery info and details.", height: 780 },
  { slug: "status-page", name: "Status page", description: "Overall status, 90-day uptime per service, current and past incidents, and subscribe.", height: 980 },
  { slug: "error-pages", name: "Error pages", description: "404 with search and links, 500 with retry and support, and a maintenance page with progress.", height: 640 },
];

export const blocks = meta.map((m) => ({
  ...m,
  Block: lazyBlock(mods[`./${m.slug}.tsx`]),
  loadCode: async () => ({ ts: await raws[`./${m.slug}.tsx`](), js: await rawsJs[`../registry/__generated__/js/blocks/${m.slug}.jsx`]() }),
}));
