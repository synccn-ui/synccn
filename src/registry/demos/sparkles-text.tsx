import { SparklesText } from "@/registry/ui/sparkles-text";

export default function SparklesTextDemo() {
  return (
    <p className="text-center text-4xl font-semibold tracking-tight sm:text-5xl">
      Ship something <SparklesText>magical</SparklesText>
    </p>
  );
}
