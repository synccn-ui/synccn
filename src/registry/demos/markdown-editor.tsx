import { MarkdownEditor } from "@/registry/ui/markdown-editor";

const START = `## Release notes

This release adds **saved views** and a faster table. Read the [docs](https://synccn.com/docs) for details.

- Saved views you can share by link
- \`Cmd+K\` opens the command menu
- [x] Keyboard shortcuts for every action
- [ ] Bulk edit

> Tip: press Enter at the end of a list item to start the next one.`;

export default function MarkdownEditorDemo() {
  return <MarkdownEditor defaultValue={START} className="max-w-2xl" />;
}
