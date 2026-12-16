"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Mic, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface VoiceInputProps {
  /** Called with the recording when the person stops. */
  onRecorded?: (audio: Blob, durationMs: number) => void;
  /** Called with live speech-to-text where the browser supports it (Chrome, Edge, Safari). */
  onTranscript?: (text: string, final: boolean) => void;
  /** Language for speech-to-text, e.g. "en-US". */
  lang?: string;
  /**
   * Stops by itself after this many seconds.
   * @default 120
   */
  maxDuration?: number;
  /** Extra classes for the root element. */
  className?: string;
}

type SpeechRec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null };
const BARS = 28;

/**
 * A microphone button for voice prompts and notes. While recording it shows a live waveform
 * and timer, with stop and cancel. It hands back the audio, plus a live transcript where the
 * browser can make one.
 */
export function VoiceInput({ onRecorded, onTranscript, lang, maxDuration = 120, className }: VoiceInputProps) {
  const [state, setState] = useState<"idle" | "asking" | "recording" | "error">("idle");
  const [levels, setLevels] = useState<number[]>(() => new Array(BARS).fill(0));
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const live = useRef<{ stream: MediaStream; ctx: AudioContext; rec: MediaRecorder; raf: number; started: number; keep: boolean; speech?: SpeechRec } | null>(null);

  const cleanup = () => {
    const l = live.current;
    if (!l) return;
    cancelAnimationFrame(l.raf);
    l.stream.getTracks().forEach((t) => t.stop());
    l.ctx.close().catch(() => {});
    l.speech?.stop();
    live.current = null;
  };
  useEffect(() => cleanup, []);

  const stop = (keep: boolean) => {
    const l = live.current;
    if (!l) return;
    l.keep = keep;
    if (l.rec.state !== "inactive") l.rec.stop();
    else cleanup();
    setState("idle");
    setLevels(new Array(BARS).fill(0));
  };

  const start = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) return (setError("This browser can't record audio."), setState("error"));
    setState("asking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        const l = live.current;
        if (l?.keep) onRecorded?.(new Blob(chunks, { type: rec.mimeType }), performance.now() - l.started);
        cleanup();
      };
      rec.start();
      const buf = new Uint8Array(analyser.fftSize);
      let last = 0;
      const tick = (t: number) => {
        const l = live.current;
        if (!l) return;
        if (t - last > 70) {
          last = t;
          analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += ((v - 128) / 128) ** 2;
          const level = Math.min(1, Math.sqrt(sum / buf.length) * 4);
          setLevels((s) => [...s.slice(1), level]);
          const secs = (t - l.started) / 1000;
          setElapsed(secs);
          if (secs >= maxDuration) return stop(true);
        }
        l.raf = requestAnimationFrame(tick);
      };
      live.current = { stream, ctx, rec, raf: requestAnimationFrame(tick), started: performance.now(), keep: false };
      const SR = (window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
      if (onTranscript && SR) {
        const sr = new SR();
        sr.lang = lang ?? navigator.language;
        sr.interimResults = true;
        sr.continuous = true;
        let finalText = "";
        sr.onresult = (e) => {
          let interim = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const r = e.results[i];
            if (r.isFinal) finalText += r[0].transcript;
            else interim += r[0].transcript;
          }
          onTranscript((finalText + interim).trim(), !interim);
        };
        try {
          sr.start();
          live.current.speech = sr;
        } catch {
          // Speech-to-text is optional.
        }
      }
      setElapsed(0);
      setState("recording");
    } catch (e) {
      setError((e as Error).name === "NotAllowedError" ? "Microphone access was blocked. Allow it in the address bar to record." : "Couldn't start the microphone.");
      setState("error");
    }
  };

  const mmss = `${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, "0")}`;

  return (
    <div className={cn("inline-grid justify-items-center gap-2", className)}>
      {state === "recording" ? (
        <div className="flex h-11 animate-in items-center gap-2 rounded-full border bg-card pl-3 pr-1.5 shadow-sm">
          <span className="size-2 shrink-0 animate-pulse rounded-full bg-destructive" aria-hidden />
          <div className="flex h-6 items-center gap-[2px]" aria-hidden>
            {levels.map((l, i) => (
              <span key={i} className="w-[3px] rounded-full bg-foreground/80 transition-[height] duration-75" style={{ height: `${Math.max(12, l * 100)}%` }} />
            ))}
          </div>
          <span className="w-10 text-right text-xs tabular-nums text-muted-foreground" role="timer" aria-label={`Recording, ${mmss}`}>
            {mmss}
          </span>
          <button type="button" onClick={() => stop(false)} aria-label="Cancel recording" className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground">
            <X className="size-4" />
          </button>
          <button type="button" onClick={() => stop(true)} aria-label="Stop and use recording" className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90">
            <Check className="size-4" />
          </button>
        </div>
      ) : (
        <button type="button" onClick={start} disabled={state === "asking"} aria-label="Record voice" className="grid size-11 place-items-center rounded-full border bg-card shadow-sm transition-[transform,background-color] hover:bg-accent active:scale-95 disabled:opacity-60">
          {state === "asking" ? <Loader2 className="size-4 animate-spin" /> : <Mic className="size-4" />}
        </button>
      )}
      {error && (
        <p role="alert" className="max-w-64 text-center text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
