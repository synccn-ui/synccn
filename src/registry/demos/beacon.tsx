import { Download, Filter, Share2 } from "lucide-react";
import { Beacon } from "@/registry/ui/beacon";
import { Button } from "@/registry/ui/button";

export default function BeaconDemo() {
  return (
    <div className="grid w-full max-w-lg gap-3 rounded-2xl border bg-card p-4 pb-48">
      <div className="flex items-center gap-2">
        <p className="mr-auto font-semibold">Revenue report</p>
        <span className="relative">
          <Button variant="outline" size="sm">
            <Filter /> Saved views
          </Button>
          <Beacon title="New: saved views" className="absolute -right-2 -top-2">
            Save any combination of filters and share it with your team as a link.
          </Beacon>
        </span>
        <Button variant="outline" size="icon-sm" aria-label="Share">
          <Share2 />
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Download">
          <Download />
        </Button>
      </div>
      <div className="flex h-32 items-end gap-1.5 rounded-xl bg-muted/40 p-3" aria-hidden>
        {[38, 52, 45, 61, 58, 72, 66, 80, 74, 91, 86, 98].map((h, i) => (
          <span key={i} className="flex-1 rounded-sm bg-primary/70" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}
