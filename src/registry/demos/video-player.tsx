import { VideoPlayer } from "@/registry/ui/video-player";

const VTT = `WEBVTT

00:00.500 --> 00:02.800
A flower opens in the morning light.

00:03.000 --> 00:05.600
Petals unfold, one after another.
`;

const captions = `data:text/vtt;charset=utf-8,${encodeURIComponent(VTT)}`;

export default function VideoPlayerDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-2">
      <VideoPlayer
        src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
        label="Flower timelapse"
        chapters={[
          { time: 0, title: "Bud" },
          { time: 2, title: "Opening" },
          { time: 4, title: "Full bloom" },
        ]}
        tracks={[{ src: captions, srcLang: "en", label: "English" }]}
      />
      <p className="text-center text-xs text-muted-foreground">Click the video, then try Space, J/L, arrows, M, F, C or 0–9.</p>
    </div>
  );
}
