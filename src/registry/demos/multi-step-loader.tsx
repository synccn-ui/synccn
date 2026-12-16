"use client";

import { useState } from "react";
import { Rocket } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { MultiStepLoader } from "@/registry/ui/multi-step-loader";

const STEPS = ["Cloning repository", "Installing dependencies", "Building the app", "Running checks", "Uploading assets", "Going live"];

export default function MultiStepLoaderDemo() {
  const [loading, setLoading] = useState(false);
  return (
    <div className="grid w-full max-w-md justify-items-center gap-6">
      <MultiStepLoader variant="inline" steps={STEPS} loading loop duration={1} />
      <Button onClick={() => (setLoading(true), setTimeout(() => setLoading(false), STEPS.length * 1100 + 600))}>
        <Rocket /> Full-screen version
      </Button>
      <MultiStepLoader steps={STEPS} loading={loading} duration={1.1} onClose={() => setLoading(false)} />
    </div>
  );
}
