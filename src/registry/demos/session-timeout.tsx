"use client";

import { useState } from "react";
import { Button } from "@/registry/ui/button";
import { SessionTimeout, useIdle } from "@/registry/ui/session-timeout";

const TIMEOUT = 15000;
const WARNING = 10000;
// The hook and the dialog share a channel, so "Stay signed in" resets both.
const CHANNEL = "session-timeout-demo";

export default function SessionTimeoutDemo() {
  const [signedIn, setSignedIn] = useState(true);
  const idle = useIdle({ timeout: TIMEOUT, warningTime: WARNING, channel: CHANNEL, disabled: !signedIn });

  return (
    <div className="grid w-full max-w-sm gap-4 text-center">
      <div className="grid gap-1.5 rounded-xl border bg-card p-4">
        <p className="text-sm font-medium">{signedIn ? "Signed in as ada@acme.com" : "Signed out"}</p>
        <p className="text-[13px] text-muted-foreground">
          {signedIn ? (
            <>
              Idle session ends in{" "}
              <span className="font-mono tabular-nums text-foreground">{(idle.remaining / 1000).toFixed(0)}s</span> — the warning opens with 10s
              left. Move your pointer to stay active.
            </>
          ) : (
            "Sign back in to restart the timer."
          )}
        </p>
      </div>
      <div className="flex justify-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (signedIn) idle.reset();
            else setSignedIn(true);
          }}
        >
          {signedIn ? "Reset timer" : "Sign in"}
        </Button>
        {signedIn && (
          <Button variant="ghost" size="sm" onClick={() => setSignedIn(false)}>
            Sign out
          </Button>
        )}
      </div>
      {signedIn && (
        <SessionTimeout
          timeout={TIMEOUT}
          warningTime={WARNING}
          channel={CHANNEL}
          onTimeout={() => setSignedIn(false)}
          onExtend={() => new Promise((r) => setTimeout(r, 600))}
        />
      )}
    </div>
  );
}
