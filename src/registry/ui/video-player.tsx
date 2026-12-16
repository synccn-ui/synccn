"use client";

import type * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Captions,
  CaptionsOff,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useClickOutside } from "@/lib/hooks";

const time = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export interface VideoChapter {
  /** Start of the chapter, in seconds. */
  time: number;
  /** Chapter name, shown on the scrubber and next to the clock. */
  title: string;
}

export interface VideoTrack {
  /** WebVTT file URL (a `data:` URL works too). */
  src: string;
  /** BCP-47 language tag, e.g. "en". */
  srcLang: string;
  /** Name shown in the captions menu. */
  label: string;
  /** Turns this track on as soon as captions are enabled. */
  default?: boolean;
}

export interface VideoPlayerProps {
  /** Video file URL. */
  src: string;
  /** Poster image shown before playback starts. */
  poster?: string;
  /** Caption and subtitle tracks. Enables the captions button. */
  tracks?: VideoTrack[];
  /** Chapter markers drawn on the scrubber. */
  chapters?: VideoChapter[];
  /** Accessible name for the player. */
  label?: string;
  /**
   * Starting volume, from 0 to 1.
   * @default 1
   */
  defaultVolume?: number;
  /** Starts playing as soon as it can (muted, so browsers allow it). */
  autoPlay?: boolean;
  /** Loops back to the start when it ends. */
  loop?: boolean;
  /**
   * Milliseconds of no pointer movement before the controls hide while playing.
   * @default 2600
   */
  idleDelay?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Video with its own controls: a scrubber that shows buffered ranges, chapter
 * markers and a hover time preview, plus volume, speed, captions, picture-in-picture
 * and fullscreen. The controls fade away while it plays and you sit still.
 */
export function VideoPlayer({
  src,
  poster,
  tracks = [],
  chapters = [],
  label = "Video player",
  defaultVolume = 1,
  autoPlay = false,
  loop = false,
  idleDelay = 2600,
  className,
}: VideoPlayerProps) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scrubbing = useRef(false);
  const speedMenu = useRef<HTMLDivElement>(null);

  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [started, setStarted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(defaultVolume);
  const [muted, setMuted] = useState(autoPlay);
  const [speed, setSpeed] = useState(1);
  const [captions, setCaptions] = useState(() => tracks.some((t) => t.default));
  const [pip, setPip] = useState(false);
  const [full, setFull] = useState(false);
  const [menu, setMenu] = useState<"speed" | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [visible, setVisible] = useState(true);

  const pct = duration ? Math.min(1, current / duration) : 0;
  const chapterAt = (t: number) => [...chapters].filter((c) => c.time <= t + 0.01).sort((a, b) => b.time - a.time)[0];
  const chapter = chapterAt(current);
  const closeMenu = useCallback(() => setMenu(null), []);
  useClickOutside(speedMenu, closeMenu, !!menu);

  const wake = useCallback(() => {
    setVisible(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setVisible(false), idleDelay);
  }, [idleDelay]);

  useEffect(() => () => clearTimeout(idle.current), []);
  useEffect(() => {
    if (!playing || menu) setVisible(true);
  }, [playing, menu]);

  const controlsShown = visible || !playing || !!menu;

  // Keep the element in sync with state the DOM owns.
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    el.volume = volume;
    el.muted = muted;
    el.playbackRate = speed;
  }, [volume, muted, speed]);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    for (const t of Array.from(el.textTracks)) t.mode = "disabled";
    if (!captions || !tracks.length) return;
    const list = Array.from(el.textTracks);
    const pick = list.find((t) => tracks.find((x) => x.default && x.srcLang === t.language)) ?? list[0];
    if (pick) pick.mode = "showing";
  }, [captions, tracks]);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const on = () => setPip(true);
    const off = () => setPip(false);
    el.addEventListener("enterpictureinpicture", on);
    el.addEventListener("leavepictureinpicture", off);
    return () => {
      el.removeEventListener("enterpictureinpicture", on);
      el.removeEventListener("leavepictureinpicture", off);
    };
  }, []);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggle = useCallback(() => {
    const el = video.current;
    if (!el) return;
    setStarted(true);
    if (el.paused) el.play().catch(() => setPlaying(false));
    else el.pause();
  }, []);

  const seekTo = useCallback(
    (t: number) => {
      const el = video.current;
      if (!el || !Number.isFinite(el.duration)) return;
      const next = Math.min(el.duration, Math.max(0, t));
      el.currentTime = next;
      setCurrent(next);
    },
    []
  );
  const skip = useCallback((d: number) => seekTo((video.current?.currentTime ?? 0) + d), [seekTo]);

  const fullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else root.current?.requestFullscreen?.().catch(() => {});
  }, []);

  const togglePip = useCallback(async () => {
    const el = video.current as (HTMLVideoElement & { requestPictureInPicture?: () => Promise<unknown> }) | null;
    if (!el?.requestPictureInPicture) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await el.requestPictureInPicture();
    } catch {
      /* user gesture or unsupported */
    }
  }, []);

  const timeAt = (clientX: number) => {
    const r = bar.current?.getBoundingClientRect();
    if (!r || !r.width || !duration) return 0;
    return Math.min(duration, Math.max(0, ((clientX - r.left) / r.width) * duration));
  };

  const onBarDown = (e: React.PointerEvent<HTMLDivElement>) => {
    scrubbing.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    seekTo(timeAt(e.clientX));
  };
  const onBarMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = timeAt(e.clientX);
    setHover(t);
    if (scrubbing.current) seekTo(t);
  };
  const endScrub = () => {
    scrubbing.current = false;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const k = e.key;
    const target = e.target as HTMLElement;
    if (k === "Escape" && menu) return (e.preventDefault(), setMenu(null));
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // Let focused controls keep their own keys: buttons activate on Space/Enter, sliders own the arrows.
    if ((k === " " || k === "Enter") && target.closest("button")) return;
    if (k.startsWith("Arrow") && target.closest("[data-own-arrows]")) return;
    if (target.closest("[role=menu]")) return;
    const digit = /^[0-9]$/.test(k);
    const handled = [" ", "k", "K", "j", "J", "l", "L", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "m", "M", "f", "F", "c", "C"].includes(k) || digit;
    if (!handled) return;
    e.preventDefault();
    wake();
    if (k === " " || k === "k" || k === "K") toggle();
    else if (k === "j" || k === "J") skip(-10);
    else if (k === "l" || k === "L") skip(10);
    else if (k === "ArrowLeft") skip(-5);
    else if (k === "ArrowRight") skip(5);
    else if (k === "ArrowUp") (setMuted(false), setVolume(Math.min(1, Math.round((volume + 0.1) * 10) / 10)));
    else if (k === "ArrowDown") setVolume(Math.max(0, Math.round((volume - 0.1) * 10) / 10));
    else if (k === "m" || k === "M") setMuted((m) => !m);
    else if (k === "f" || k === "F") fullscreen();
    else if (k === "c" || k === "C") tracks.length && setCaptions((c) => !c);
    else if (digit) seekTo((duration * Number(k)) / 10);
  };

  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const btn =
    "grid size-9 shrink-0 place-items-center rounded-lg text-white/90 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  return (
    <div
      ref={root}
      tabIndex={0}
      role="region"
      aria-label={label}
      onKeyDown={onKeyDown}
      onPointerMove={wake}
      onPointerLeave={() => playing && setVisible(false)}
      className={cn(
        "group relative isolate aspect-video w-full select-none overflow-hidden rounded-xl bg-black text-white outline-none focus-visible:ring-2 focus-visible:ring-ring",
        !controlsShown && "cursor-none",
        className
      )}
    >
      <video
        ref={video}
        src={src}
        poster={poster}
        loop={loop}
        autoPlay={autoPlay}
        muted={autoPlay}
        playsInline
        preload="metadata"
        onClick={toggle}
        onPlay={() => (setPlaying(true), setStarted(true), wake())}
        onPause={() => (setPlaying(false), setVisible(true))}
        onEnded={() => setPlaying(false)}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onDurationChange={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        onTimeUpdate={(e) => !scrubbing.current && setCurrent(e.currentTarget.currentTime)}
        onProgress={(e) => {
          const el = e.currentTarget;
          setBuffered(el.buffered.length ? el.buffered.end(el.buffered.length - 1) : 0);
        }}
        className="size-full bg-black object-contain"
      >
        {tracks.map((t) => (
          <track key={t.src + t.srcLang} kind="captions" src={t.src} srcLang={t.srcLang} label={t.label} default={t.default} />
        ))}
      </video>

      {waiting && playing && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <Loader2 className="size-10 animate-spin text-white/80" aria-hidden />
          <span className="sr-only">Loading</span>
        </div>
      )}

      {!started && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Play"
          className="absolute inset-0 grid place-items-center bg-black/25 transition-colors hover:bg-black/35 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
        >
          <span className="grid size-16 place-items-center rounded-full bg-white/15 backdrop-blur-sm ring-1 ring-white/30 transition-transform group-hover:scale-105">
            <Play className="ml-1 size-7 fill-current" aria-hidden />
          </span>
        </button>
      )}

      <div
        className={cn(
          "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-2 pb-2 pt-10 transition-opacity duration-200",
          controlsShown ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        {/* Scrubber */}
        <div className="px-1">
          <div
            ref={bar}
            role="slider"
            tabIndex={0}
            data-own-arrows
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(current)}
            aria-valuetext={`${time(current)} of ${time(duration)}`}
            onPointerDown={onBarDown}
            onPointerMove={onBarMove}
            onPointerUp={endScrub}
            onPointerCancel={endScrub}
            onPointerLeave={() => setHover(null)}
            onKeyDown={(e) => {
              const d = { ArrowRight: 5, ArrowLeft: -5, PageUp: 30, PageDown: -30 }[e.key];
              if (d) (e.preventDefault(), e.stopPropagation(), wake(), skip(d));
              else if (e.key === "Home") (e.preventDefault(), e.stopPropagation(), seekTo(0));
              else if (e.key === "End") (e.preventDefault(), e.stopPropagation(), seekTo(duration));
            }}
            className="group/bar relative flex h-5 cursor-pointer touch-none items-center rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <div className="relative h-1 w-full rounded-full bg-white/25 transition-[height] group-hover/bar:h-1.5">
              <div className="absolute inset-y-0 left-0 rounded-full bg-white/35" style={{ width: `${duration ? (buffered / duration) * 100 : 0}%` }} />
              <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${pct * 100}%` }} />
              {chapters
                .filter((c) => c.time > 0 && duration && c.time < duration)
                .map((c) => (
                  <span
                    key={`${c.time}-${c.title}`}
                    aria-hidden
                    title={c.title}
                    className="absolute top-1/2 h-2.5 w-0.5 -translate-y-1/2 rounded-full bg-black/70"
                    style={{ left: `${(c.time / duration) * 100}%` }}
                  />
                ))}
              <span
                className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary opacity-0 transition-opacity group-hover/bar:opacity-100 group-focus-visible/bar:opacity-100"
                style={{ left: `${pct * 100}%` }}
                aria-hidden
              />
            </div>
            {hover !== null && duration > 0 && (
              <span
                aria-hidden
                className="pointer-events-none absolute -top-7 w-max max-w-48 -translate-x-1/2 truncate rounded-md bg-black/85 px-1.5 py-0.5 text-xs tabular-nums text-white shadow-md"
                style={{ left: `clamp(2.5rem, ${(hover / duration) * 100}%, calc(100% - 2.5rem))` }}
              >
                {chapterAt(hover) && <span className="mr-1 text-white/70">{chapterAt(hover)!.title}</span>}
                {time(hover)}
              </span>
            )}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-0.5">
          <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className={btn}>
            {playing ? <Pause className="size-5 fill-current" aria-hidden /> : <Play className="size-5 fill-current" aria-hidden />}
          </button>

          <div className="group/vol flex items-center">
            <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className={btn}>
              <VolumeIcon className="size-5" aria-hidden />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              data-own-arrows
              aria-label="Volume"
              onChange={(e) => {
                setVolume(Number(e.target.value));
                setMuted(Number(e.target.value) === 0);
              }}
              className="h-1 w-0 cursor-pointer appearance-none rounded-full bg-white/30 opacity-0 transition-all duration-200 accent-white group-hover/vol:w-16 group-hover/vol:opacity-100 focus-visible:w-16 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:group-focus-within/vol:w-16 sm:group-focus-within/vol:opacity-100"
            />
          </div>

          <span className="ml-1 shrink-0 text-xs tabular-nums text-white/90">
            {time(current)} <span className="text-white/50">/ {time(duration)}</span>
          </span>
          {chapter && <span className="ml-2 hidden min-w-0 truncate text-xs text-white/70 sm:block">{chapter.title}</span>}

          <span className="ml-auto" />

          <div ref={speedMenu} className="relative">
            <button
              type="button"
              onClick={() => setMenu((m) => (m ? null : "speed"))}
              aria-label="Playback speed"
              aria-haspopup="menu"
              aria-expanded={menu === "speed"}
              className={cn(btn, "w-auto px-2 text-xs font-medium tabular-nums")}
            >
              {speed}&times;
            </button>
            {menu === "speed" && (
              <div role="menu" aria-label="Playback speed" className="absolute bottom-full right-0 mb-2 w-24 animate-in overflow-hidden rounded-xl border border-white/15 bg-popover p-1 text-popover-foreground shadow-lg">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="menuitemradio"
                    aria-checked={s === speed}
                    onClick={() => {
                      setSpeed(s);
                      setMenu(null);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs tabular-nums hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      s === speed && "font-medium text-primary"
                    )}
                  >
                    {s === 1 ? "Normal" : `${s}×`}
                  </button>
                ))}
              </div>
            )}
          </div>

          {tracks.length > 0 && (
            <button
              type="button"
              onClick={() => setCaptions((c) => !c)}
              aria-label="Captions"
              aria-pressed={captions}
              className={cn(btn, captions && "bg-white/20 text-white")}
            >
              {captions ? <Captions className="size-5" aria-hidden /> : <CaptionsOff className="size-5" aria-hidden />}
            </button>
          )}

          <button type="button" onClick={togglePip} aria-label="Picture in picture" aria-pressed={pip} className={cn(btn, "hidden sm:grid")}>
            <PictureInPicture2 className="size-5" aria-hidden />
          </button>

          <button type="button" onClick={fullscreen} aria-label={full ? "Exit fullscreen" : "Fullscreen"} className={btn}>
            {full ? <Minimize className="size-5" aria-hidden /> : <Maximize className="size-5" aria-hidden />}
          </button>
        </div>
      </div>
    </div>
  );
}
