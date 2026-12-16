import { TrueFocus } from "@/registry/ui/true-focus";

export default function TrueFocusDemo() {
  return (
    <div className="grid justify-items-center gap-6 text-center">
      <TrueFocus className="text-4xl font-bold tracking-tight sm:text-5xl">Design Build Ship Repeat</TrueFocus>
      <TrueFocus manual blur={2} className="text-lg text-muted-foreground">
        Move your pointer across these words
      </TrueFocus>
    </div>
  );
}
