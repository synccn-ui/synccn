"use client";

import { useRef } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { UploadQueue, useUploadQueue, type UploadFn } from "@/registry/ui/upload-queue";

const MB = 1048576;
const sample = [
  ["Product launch.mov", 5],
  ["Board deck Q4.pdf", 1.8],
  ["Team offsite photos.zip", 3.4],
  ["Logo final.svg", 0.2],
  ["Customer interviews.mp3", 2.2],
] as const;

/* Stands in for xhrUpload("/api/upload"): reports progress at roughly 1 MB/s, honours the abort signal, and fails one random file once. */
let failName = "";
const fakeUpload: UploadFn = (file, { onProgress, signal }) =>
  new Promise((resolve, reject) => {
    let loaded = 0;
    const failAt = file.name === failName ? file.size * (0.3 + Math.random() * 0.5) : Infinity;
    const timer = setInterval(() => {
      loaded = Math.min(file.size, loaded + (0.8 + Math.random() * 0.6) * MB * 0.2);
      if (loaded >= failAt) {
        failName = "";
        clearInterval(timer);
        return reject(new Error("Server returned 502. Try again."));
      }
      onProgress(loaded, file.size);
      if (loaded >= file.size) {
        clearInterval(timer);
        resolve({ url: `/files/${encodeURIComponent(file.name)}` });
      }
    }, 200);
    signal.addEventListener("abort", () => {
      clearInterval(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const makeFiles = () => sample.map(([name, size]) => new File([new ArrayBuffer(Math.round(size * MB))], name));

export default function UploadQueueDemo() {
  const queue = useUploadQueue({ upload: fakeUpload, concurrency: 2 });
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="grid w-full max-w-md gap-3">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => {
            failName = sample[Math.floor(Math.random() * sample.length)][0];
            queue.add(makeFiles());
          }}
        >
          Upload 5 sample files
        </Button>
        <Button size="sm" variant="outline" onClick={() => input.current?.click()}>
          <Plus /> Choose files
        </Button>
        {queue.count > 0 && (
          <Button size="sm" variant="ghost" onClick={queue.clearFinished}>
            Clear finished
          </Button>
        )}
        <input
          ref={input}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            if (e.target.files) queue.add(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      <UploadQueue queue={queue} variant="inline" droppable />
    </div>
  );
}
