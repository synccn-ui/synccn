import { Phone, Rocket } from "lucide-react";
import { PulsatingButton } from "@/registry/ui/pulsating-button";

export default function PulsatingButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <PulsatingButton>
        <Rocket /> Start free trial
      </PulsatingButton>
      <PulsatingButton pulseColor="var(--success)" className="rounded-full bg-success text-white hover:bg-success/90">
        <Phone /> Join call
      </PulsatingButton>
    </div>
  );
}
