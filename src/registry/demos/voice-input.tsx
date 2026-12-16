"use client";

import { useEffect, useState } from "react";
import { VoiceInput } from "@/registry/ui/voice-input";

export default function VoiceInputDemo() {
  const [clips, setClips] = useState<{ url: string; secs: number }[]>([]);
  const [text, setText] = useState("");
  useEffect(() => () => clips.forEach((c) => URL.revokeObjectURL(c.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid w-full max-w-md justify-items-center gap-4">
      <VoiceInput onTranscript={(t) => setText(t)} onRecorded={(blob, ms) => setClips((c) => [{ url: URL.createObjectURL(blob), secs: Math.round(ms / 1000) }, ...c].slice(0, 3))} />
      <p className="min-h-5 text-center text-sm text-muted-foreground" aria-live="polite">
        {text || "Press the mic and say something. Your browser will ask first."}
      </p>
      {clips.map((c) => (
        <audio key={c.url} src={c.url} controls className="h-9 w-full" aria-label={`Recording, ${c.secs} seconds`} />
      ))}
    </div>
  );
}
