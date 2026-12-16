import { TypingIndicator } from "@/registry/ui/typing-indicator";

export default function TypingIndicatorDemo() {
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="justify-self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground">Can you send the latest numbers?</div>
      <TypingIndicator />
      <div className="border-t pt-3">
        <TypingIndicator variant="inline" names={["synccn"]} />
      </div>
      <TypingIndicator variant="inline" names={["synccn", "Guest 1", "Guest 2"]} />
    </div>
  );
}
