import { CodeEditor } from "@/registry/ui/code-editor";

const START = `import { Button } from "@/components/ui/button";

export function Counter() {
  const [count, setCount] = useState(0);
  // Try Tab, Shift+Tab, Enter after "{" and typing brackets
  return (
    <Button onClick={() => setCount(count + 1)}>
      Clicked {count} times
    </Button>
  );
}
`;

export default function CodeEditorDemo() {
  return <CodeEditor filename="counter.tsx" defaultValue={START} className="max-w-2xl" />;
}
