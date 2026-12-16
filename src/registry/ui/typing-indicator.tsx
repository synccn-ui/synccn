import { cn } from "@/lib/utils";

export interface TypingIndicatorProps {
  /** Who is typing. Shows "X is typing" or "X and Y are typing". Omit for dots only. */
  names?: string[];
  /** @default "bubble" */
  variant?: "bubble" | "inline";
  /** Extra classes for the root element. */
  className?: string;
}

const who = (n: string[]) => (n.length === 1 ? `${n[0]} is typing` : n.length === 2 ? `${n[0]} and ${n[1]} are typing` : `${n[0]} and ${n.length - 1} others are typing`);

/** Three bouncing dots that say someone is writing, in a chat bubble or inline under a thread. */
export function TypingIndicator({ names = [], variant = "bubble", className }: TypingIndicatorProps) {
  const dots = (
    <span className="inline-flex items-center gap-[3px]" aria-hidden>
      <style>{`@keyframes typing-dot{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-3px);opacity:1}}`}</style>
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-1.5 rounded-full bg-current motion-safe:animate-[typing-dot_1.2s_ease-in-out_infinite]" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </span>
  );
  const label = names.length ? who(names) : "Typing";
  return (
    <span role="status" aria-label={label} className={cn("inline-flex items-center gap-2 text-muted-foreground", className)}>
      {variant === "bubble" ? <span className="inline-flex h-9 items-center rounded-2xl rounded-bl-md border bg-muted px-3.5">{dots}</span> : dots}
      {names.length > 0 && <span className="text-xs">{label}…</span>}
    </span>
  );
}
