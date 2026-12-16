"use client";

import { PromptLibrary } from "@/registry/ui/prompt-library";
import { toast } from "@/registry/ui/toast";

export default function PromptLibraryDemo() {
  return (
    <PromptLibrary
      className="max-w-3xl"
      onUse={(p) => toast.success("Prompt ready", { description: p })}
      templates={[
        { id: "review", group: "Code", title: "Review a pull request", template: "Review this {{language}} pull request for bugs, security issues and readability. Focus on {{focus}}. Keep each comment under two sentences." },
        { id: "tests", group: "Code", title: "Write tests", template: "Write {{framework}} tests for the {{function}} function. Cover the happy path, empty input and at least two edge cases." },
        { id: "release", group: "Writing", title: "Release notes", template: "Turn these changes into release notes for {{audience}}. Lead with what's new for them, keep it under {{words}} words:\n\n{{changes}}" },
        { id: "email", group: "Writing", title: "Reply to a customer", template: "Write a friendly reply to a customer who asked about {{topic}}. Tone: {{tone}}. End with one clear next step." },
      ]}
    />
  );
}
