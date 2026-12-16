/**
 * Release notes. Each change names the registry items it touches; those items carry the
 * note in their `meta.changes`, which `synccn update` shows before merging.
 * Mark a change `breaking` when code using the component has to change.
 */
export const releases = [
  {
    date: "2026-12-16",
    title: "Agent tools, charts, inputs, motion effects and nine new blocks",
    changes: [
      { items: ["agent-checkpoints", "agent-inbox", "agent-lanes", "agent-monitor", "agent-tree", "approval-card", "attachments", "autonomy-dial", "away-summary", "decision-card", "email-draft", "fallback-chain", "fan-out-grid", "inline-diff", "memory-panel", "message-actions", "permission-request", "prompt-library", "review-center", "run-controls", "smart-recommendation", "thinking-loader", "trace-waterfall"], summary: "New AI component." },
      { items: ["app-launcher", "background-beams", "background-boxes", "beacon", "book", "box-reveal", "bullet-chart", "candlestick-chart", "card-stack", "cascader", "checkbox-tree", "click-spark", "clock", "code-editor", "comment-thread", "container-scroll", "cool-mode", "coverflow", "cron-input", "danger-confirm", "direction-aware-hover", "elastic-slider", "evervault-card", "expandable-tabs", "flickering-grid", "flip-clock", "floating-navbar", "floating-panel", "focus-cards", "folder", "glare-card", "glitch-text", "grain", "icon-cloud", "image-trail", "image-zoom", "interactive-hover-button", "keyboard", "knob", "lamp", "leaderboard", "lens", "light-rays", "link-preview", "liquid-glass", "live-cursors", "magnet-lines", "markdown-editor", "marquee-3d", "masked-input", "month-picker", "morphing-text", "moving-border", "multi-step-loader", "neon-card", "notification-stack", "nps-input", "org-chart", "pager", "pointer", "progressive-blur", "pulsating-button", "radial-bar-chart", "radio-cards", "rainbow-button", "range-histogram", "rating-summary", "roadmap", "scatter-chart", "scratch-to-reveal", "scroll-velocity", "segmented-control", "selection-toolbar", "slide-to-confirm", "sparkles-text", "split-button", "starfield", "stateful-button", "sticky-scroll-reveal", "stories", "success-check", "swatch-picker", "swipe-deck", "text-hover-effect", "time-slots", "token-flow", "tracing-beam", "treemap", "true-focus", "typing-indicator", "vanish-input", "video-grid", "voice-input", "waterfall-chart", "wave-text", "wavy-background", "whats-new", "workspace-switcher"], summary: "New component." },
      { items: ["agent-control", "mail", "team-chat", "file-manager", "landing", "blog-article", "product-page", "status-page", "error-pages"], summary: "New block." },
    ],
  },
  {
    date: "2026-12-15",
    title: "Flow editor, data grid, block editor, app shell and 32 more",
    changes: [
      { items: ["data-grid", "flow-editor", "file-explorer", "sankey-chart", "sunburst-chart", "history-panel", "block-editor", "schema-form", "swipe-actions", "bottom-sheet", "video-player", "presence-stack", "save-status"], summary: "New component." },
      { items: ["artifact-panel", "voice-orb", "suggested-edits"], summary: "New AI component." },
      { items: ["async-select", "field-array", "duration-input", "timezone-select", "tree-table", "detail-panel", "combo-chart", "resource-timeline", "confirm", "top-loader", "session-timeout", "upload-queue", "app-shell", "page-header", "dashboard-grid", "date-strip", "markdown", "api-playground", "share-sheet", "pull-to-refresh"], summary: "New component." },
    ],
  },
  {
    date: "2026-11-26",
    title: "AI components, developer tools and four new blocks",
    changes: [
      { items: ["ai-message", "streaming-text", "reasoning", "tool-call", "sources", "prompt-suggestions", "model-selector", "agent-plan", "context-meter", "conversation"], summary: "New AI component." },
      { items: ["json-viewer", "log-viewer", "key-value-editor", "command-snippet", "usage-meter", "onboarding-checklist", "event-calendar", "mention-input", "transfer-list", "interactive-grid", "currency-input", "theme-toggle", "shortcut-recorder", "emoji-picker", "image-cropper", "secret-field", "relative-time", "masonry", "tree-view", "virtual-list", "radar-chart", "stacked-bar-chart", "gantt-chart", "popconfirm", "shortcuts-dialog", "action-bar", "wizard", "error-boundary", "network-status", "feedback-widget", "expandable-card", "text-reveal"], summary: "New component." },
      { items: ["ai-chat", "billing", "project-management", "crm"], summary: "New block." },
    ],
  },
  {
    date: "2026-11-23",
    title: "Signature components, app blocks and synccn sync",
    changes: [
      { items: ["data-view", "filter-builder", "activity-timeline", "command-center", "inspector-drawer", "permissions-matrix", "async-state"], summary: "New component." },
      { items: ["analytics", "developer-platform", "saas-admin"], summary: "New block." },
      { items: ["calendar", "date-picker", "countdown", "heatmap", "week-schedule"], summary: "Read the current time after the page loads, so Next.js can prerender pages that use them." },
      { items: ["hooks"], summary: "Added useNow(), the current time in the browser only." },
      { items: ["checkbox"], summary: "Takes aria-label for checkboxes with no visible label." },
      { items: ["stat-card"], summary: "New changeLabel and goodWhen props for the comparison line." },
      { items: ["copy-button", "code-block", "clipboard"], summary: "copyText moved from lib/utils to lib/clipboard, so lib/utils matches shadcn's exactly. Manual installs: update the import.", breaking: true },
    ],
  },
  {
    date: "2026-11-22",
    title: "TypeScript, Next.js and the shadcn registry",
    changes: [
      { items: ["*"], summary: "Every component is written in strict TypeScript, with a JavaScript version generated from it." },
      { items: ["*"], summary: "Installable with the shadcn CLI from the @synccn registry." },
    ],
  },
];

/** Changes that mention an item, newest first. "*" means every item. */
export const changesFor = (name) => releases.flatMap((r) => r.changes.filter((c) => c.items.includes(name) || c.items.includes("*")).map((c) => ({ date: r.date, summary: c.summary, ...(c.breaking ? { breaking: true } : {}) })));
