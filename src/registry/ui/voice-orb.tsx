"use client";

import type * as React from "react";
import { useEffect, useRef } from "react";
import { useMediaQuery } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export type VoiceOrbState = "idle" | "listening" | "thinking" | "speaking";

export interface VoiceOrbProps {
  /**
   * What the voice agent is doing. Idle rests, listening breathes, thinking turns slowly, speaking follows the audio.
   * @default "idle"
   */
  state?: VoiceOrbState;
  /** Loudness from 0 to 1, when you measure it yourself. Takes priority over stream and audioElement. */
  level?: number;
  /** A microphone or remote stream to measure, e.g. from getUserMedia or WebRTC. */
  stream?: MediaStream | null;
  /** An audio element to measure, e.g. the agent's text-to-speech. Its sound is still played. */
  audioElement?: HTMLAudioElement | null;
  /**
   * Width and height in pixels.
   * @default 160
   */
  size?: number;
  /**
   * Text under the orb. true shows the state ("Listening…"), a string or node replaces it, false hides it (screen readers still hear the state).
   * @default true
   */
  caption?: boolean | React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

const LABEL: Record<VoiceOrbState, string> = {
  idle: "Ready",
  listening: "Listening…",
  thinking: "Thinking…",
  speaking: "Speaking…",
};

// Reduced motion: the orb stays still and only its opacity says what's happening.
const STILL: Record<VoiceOrbState, number> = { idle: 0.55, listening: 0.8, thinking: 0.7, speaking: 1 };

// createMediaElementSource can only be called once per element, so sources are shared.
const elementSources = new WeakMap<HTMLMediaElement, { ctx: AudioContext; source: MediaElementAudioSourceNode }>();

type Meter = { analyser: AnalyserNode; buf: Uint8Array<ArrayBuffer>; stop: () => void };

function meterFor(stream: MediaStream | null | undefined, el: HTMLAudioElement | null | undefined): Meter | null {
  const AC = typeof window !== "undefined" ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
  if (!AC || (!stream && !el)) return null;
  try {
    if (stream) {
      const ctx = new AC();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      const src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return { analyser, buf: new Uint8Array(analyser.fftSize), stop: () => (src.disconnect(), ctx.close().catch(() => {})) };
    }
    const media = el as HTMLAudioElement;
    let shared = elementSources.get(media);
    if (!shared) {
      const ctx = new AC();
      const source = ctx.createMediaElementSource(media);
      source.connect(ctx.destination);
      shared = { ctx, source };
      elementSources.set(media, shared);
    }
    const { ctx, source } = shared;
    const resume = () => ctx.state === "suspended" && ctx.resume().catch(() => {});
    media.addEventListener("play", resume);
    resume();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    return {
      analyser,
      buf: new Uint8Array(analyser.fftSize),
      stop: () => {
        media.removeEventListener("play", resume);
        try {
          source.disconnect(analyser);
        } catch {
          // Already disconnected.
        }
      },
    };
  } catch {
    return null;
  }
}

/**
 * An audio-reactive orb for voice agents. Soft gradient blobs swell and wobble with the voice,
 * breathe while listening and turn slowly while thinking.
 */
export function VoiceOrb({ state = "idle", level, stream, audioElement, size = 160, caption = true, className }: VoiceOrbProps) {
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const rootRef = useRef<HTMLDivElement>(null);
  const levelRef = useRef(level);
  const stateRef = useRef(state);
  const meterRef = useRef<Meter | null>(null);
  levelRef.current = level;
  stateRef.current = state;

  // Analyse a stream or audio element, created lazily in the browser.
  useEffect(() => {
    if (level !== undefined) return;
    const m = meterFor(stream, audioElement);
    meterRef.current = m;
    return () => {
      m?.stop();
      meterRef.current = null;
    };
  }, [stream, audioElement, level === undefined]); // eslint-disable-line react-hooks/exhaustive-deps

  // One animation loop writes CSS variables, so the component never re-renders per frame.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || reduced) return;
    let raf = 0;
    let smooth = 0;
    const tick = (t: number) => {
      let target = 0;
      if (levelRef.current !== undefined) target = Math.min(1, Math.max(0, levelRef.current));
      else if (meterRef.current) {
        const { analyser, buf } = meterRef.current;
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += ((buf[i] - 128) / 128) ** 2;
        target = Math.min(1, Math.sqrt(sum / buf.length) * 4);
      }
      const s = stateRef.current;
      if (s === "idle" || s === "thinking") target *= 0.3;
      smooth += (target - smooth) * (target > smooth ? 0.35 : 0.12);
      const sec = t / 1000;
      const breathe = s === "listening" ? Math.sin(sec * 2.2) * 0.035 : s === "idle" ? Math.sin(sec * 1.2) * 0.015 : 0;
      const gain = s === "speaking" ? 0.32 : 0.18;
      const wob = 2 + smooth * size * 0.09;
      el.style.setProperty("--orb-scale", (1 + breathe + smooth * gain).toFixed(4));
      el.style.setProperty("--orb-x1", (Math.sin(sec * 1.7) * wob).toFixed(2) + "px");
      el.style.setProperty("--orb-y1", (Math.cos(sec * 1.3) * wob).toFixed(2) + "px");
      el.style.setProperty("--orb-x2", (Math.cos(sec * 2.1) * wob).toFixed(2) + "px");
      el.style.setProperty("--orb-y2", (Math.sin(sec * 1.9) * wob).toFixed(2) + "px");
      el.style.setProperty("--orb-glow", (0.35 + smooth * 0.65).toFixed(3));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, size]);

  const text = caption === true ? LABEL[state] : caption === false ? null : caption;
  const blob = "absolute rounded-full blur-xl will-change-transform";

  return (
    <div className={cn("inline-grid justify-items-center gap-3", className)}>
      <div
        ref={rootRef}
        aria-hidden
        className="relative grid place-items-center"
        style={
          {
            width: size,
            height: size,
            "--orb-scale": 1,
            "--orb-x1": "0px",
            "--orb-y1": "0px",
            "--orb-x2": "0px",
            "--orb-y2": "0px",
            "--orb-glow": 0.35,
            opacity: reduced ? STILL[state] : 1,
          } as React.CSSProperties
        }
      >
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{ opacity: reduced ? 1 : state === "idle" ? 0.75 : 1, transform: reduced ? undefined : "scale(var(--orb-scale))" }}
        >
          {/* Glow */}
          <span
            className="absolute inset-[-8%] rounded-full blur-2xl"
            style={{ background: "radial-gradient(circle, oklch(0.7 0.17 265 / 0.55), transparent 70%)", opacity: reduced ? 0.5 : "var(--orb-glow)" }}
          />
          <div className={cn("absolute inset-0", !reduced && state === "thinking" && "animate-spin [animation-duration:6s]")}>
            <span
              className={cn(blob, "inset-[8%]")}
              style={{ background: "radial-gradient(circle at 35% 35%, oklch(0.78 0.15 230), oklch(0.6 0.2 275) 60%, transparent 75%)" }}
            />
            <span
              className={cn(blob, "inset-[14%] mix-blend-screen dark:mix-blend-plus-lighter")}
              style={{ background: "radial-gradient(circle at 70% 30%, oklch(0.8 0.16 330 / 0.9), transparent 62%)", transform: "translate(var(--orb-x1), var(--orb-y1))" }}
            />
            <span
              className={cn(blob, "inset-[18%] mix-blend-screen dark:mix-blend-plus-lighter")}
              style={{ background: "radial-gradient(circle at 40% 75%, oklch(0.85 0.14 190 / 0.85), transparent 60%)", transform: "translate(var(--orb-x2), var(--orb-y2))" }}
            />
            <span
              className={cn(blob, "inset-[30%] bg-primary/25 blur-lg")}
              style={{ transform: "translate(calc(var(--orb-x2) * -0.6), calc(var(--orb-y1) * -0.6))" }}
            />
          </div>
          {/* Soft highlight so it reads as a sphere */}
          <span className="absolute inset-[22%] rounded-full bg-[radial-gradient(circle_at_35%_30%,oklch(1_0_0/0.55),transparent_45%)] blur-sm" />
        </div>
      </div>
      <p role="status" aria-live="polite" className={cn("min-h-5 text-sm text-muted-foreground", text === null && "sr-only")}>
        {text ?? LABEL[state]}
      </p>
    </div>
  );
}
