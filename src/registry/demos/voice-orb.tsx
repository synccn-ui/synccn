"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { VoiceOrb, type VoiceOrbState } from "@/registry/ui/voice-orb";

const STATES: VoiceOrbState[] = ["idle", "listening", "thinking", "speaking"];

export default function VoiceOrbDemo() {
  const [state, setState] = useState<VoiceOrbState>("speaking");
  const [level, setLevel] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState("");

  // Simulated speech: syllable-like bursts while speaking, quiet room noise while listening.
  useEffect(() => {
    if (stream) return;
    let t = 0;
    const id = window.setInterval(() => {
      t += 1;
      if (state === "speaking") setLevel(Math.max(0, Math.sin(t * 0.55) * 0.5 + Math.sin(t * 1.7) * 0.25 + Math.random() * 0.25));
      else if (state === "listening") setLevel(Math.random() * 0.12);
      else setLevel(0);
    }, 90);
    return () => window.clearInterval(id);
  }, [state, stream]);

  const streamRef = useRef<MediaStream | null>(null);
  streamRef.current = stream;
  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  const toggleMic = async () => {
    setError("");
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      setStream(null);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return setError("This browser can't use the microphone.");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      setStream(s);
      setState("listening");
    } catch (e) {
      setError((e as Error).name === "NotAllowedError" ? "Microphone access was blocked. Allow it in the address bar to try again." : "Couldn't start the microphone.");
    }
  };

  return (
    <div className="grid w-full max-w-sm justify-items-center gap-6">
      {stream ? <VoiceOrb state={state} stream={stream} /> : <VoiceOrb state={state} level={level} />}
      <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Orb state">
        {STATES.map((s) => (
          <Button key={s} size="sm" variant={state === s ? "default" : "outline"} aria-pressed={state === s} onClick={() => setState(s)} className="capitalize">
            {s}
          </Button>
        ))}
      </div>
      <div className="grid justify-items-center gap-2">
        <Button size="sm" variant="soft" onClick={toggleMic}>
          {stream ? <MicOff /> : <Mic />} {stream ? "Stop microphone" : "Use microphone"}
        </Button>
        {error && (
          <p role="alert" className="max-w-64 text-center text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
