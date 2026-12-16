import { Markdown } from "@/registry/ui/markdown";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/ui/tabs";

const readme = `## create-acme-app

Scaffold a **production-ready** app in seconds. Works with *npm*, *pnpm* and ~~yarn 1~~ yarn 4.

> [!TIP]
> Run it with \`--yes\` to accept every default.

## Install

\`\`\`bash
npx create-acme-app@latest my-app
cd my-app && npm run dev
\`\`\`

## Features

- Type-safe routes and \`loader\` functions
- Auth with sessions or JWT
  - OAuth: GitHub, Google
  - Magic links
- Deploys anywhere Node runs

### Roadmap

- [x] Edge runtime
- [x] Streaming SSR
- [ ] Offline mode

## Options

| Flag | Default | Description |
|:-----|:-------:|------------:|
| \`--ts\` | \`true\` | Use TypeScript |
| \`--db\` | \`none\` | \`postgres\` or \`sqlite\` |
| \`--yes\` | \`false\` | Skip prompts |

> [!WARNING]
> Node 18 reached end of life. Use Node 20 or newer.

---

Questions? Read the [docs](https://example.com/docs), open an issue at https://github.com/acme/create-acme-app or email <help@example.com>.
`;

export default function MarkdownDemo() {
  return (
    <Tabs defaultValue="preview" className="w-full max-w-2xl">
      <TabsList>
        <TabsTrigger value="preview">Preview</TabsTrigger>
        <TabsTrigger value="source">Source</TabsTrigger>
      </TabsList>
      <div className="max-h-[560px] overflow-y-auto rounded-xl border bg-card p-5 scrollbar-thin sm:p-7">
        <TabsContent value="preview">
          <Markdown anchors idPrefix="readme-">
            {readme}
          </Markdown>
        </TabsContent>
        <TabsContent value="source">
          <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-muted-foreground">{readme}</pre>
        </TabsContent>
      </div>
    </Tabs>
  );
}
