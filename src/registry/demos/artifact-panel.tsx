"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AIMessage } from "@/registry/ui/ai-message";
import { ArtifactPanel, type ArtifactVersion } from "@/registry/ui/artifact-panel";
import { Button } from "@/registry/ui/button";

const V1 = `<!doctype html>
<html>
  <head>
    <style>
      body { margin: 0; font: 15px/1.5 system-ui, sans-serif; display: grid; place-items: center; min-height: 100vh; background: #f6f6f7; }
      .card { width: 260px; padding: 24px; border-radius: 16px; background: #fff; box-shadow: 0 1px 3px rgb(0 0 0 / 0.12); }
      h1 { margin: 0; font-size: 15px; letter-spacing: 0.04em; text-transform: uppercase; color: #71717a; }
      .price { margin: 10px 0 16px; font-size: 40px; font-weight: 650; }
      .price span { font-size: 14px; font-weight: 400; color: #71717a; }
      ul { margin: 0 0 20px; padding-left: 18px; color: #3f3f46; }
      button { width: 100%; padding: 10px; border: 0; border-radius: 10px; background: #18181b; color: #fff; font: inherit; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Pro</h1>
      <p class="price">$19<span> / month</span></p>
      <ul>
        <li>Unlimited projects</li>
        <li>Priority support</li>
      </ul>
      <button>Start free trial</button>
    </div>
  </body>
</html>`;

const V2 = V1.replace(".card { width: 260px; padding: 24px; border-radius: 16px; background: #fff; box-shadow: 0 1px 3px rgb(0 0 0 / 0.12); }", ".card { position: relative; width: 260px; padding: 24px; border-radius: 16px; background: #fff; box-shadow: 0 8px 30px rgb(0 0 0 / 0.1); }\n      .tag { position: absolute; top: 16px; right: 16px; padding: 3px 8px; border-radius: 999px; background: #eef2ff; color: #4338ca; font-size: 11px; font-weight: 600; }")
  .replace("<h1>Pro</h1>", '<span class="tag">Most popular</span>\n      <h1>Pro</h1>')
  .replace("<li>Priority support</li>", "<li>Priority support</li>\n        <li>Usage analytics</li>");

export default function ArtifactPanelDemo() {
  const [versions, setVersions] = useState<ArtifactVersion[]>([{ content: V1, label: "First draft" }]);
  const [streaming, setStreaming] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const regenerate = () => {
    if (streaming || versions.length > 1) return;
    setStreaming(true);
    setVersions((v) => [...v, { content: "", label: "Added a badge, a shadow and one more feature" }]);
    let at = 0;
    timer.current = window.setInterval(() => {
      at = Math.min(V2.length, at + 90);
      setVersions((v) => [v[0], { ...v[1], content: V2.slice(0, at) }]);
      if (at >= V2.length) {
        window.clearInterval(timer.current);
        setStreaming(false);
      }
    }, 60);
  };

  return (
    <div className="grid w-full gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="grid content-start gap-5">
        <AIMessage from="user">Make me a pricing card for the Pro plan.</AIMessage>
        <AIMessage from="assistant" model="Sonnet">
          Here's a simple Pro card — one price, two highlights and a trial button. It's in the canvas, so you can preview it or grab the HTML.
        </AIMessage>
        <div>
          <Button size="sm" variant="outline" onClick={regenerate} disabled={streaming || versions.length > 1}>
            <RefreshCw className={streaming ? "animate-spin" : undefined} /> Regenerate
          </Button>
        </div>
      </div>
      <ArtifactPanel
        title="Pro pricing card"
        kind="html"
        filename="pricing-card.html"
        versions={versions}
        streaming={streaming}
        onClose={() => {}}
        className="h-[28rem]"
      />
    </div>
  );
}
