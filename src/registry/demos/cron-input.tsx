import { CronInput } from "@/registry/ui/cron-input";

export default function CronInputDemo() {
  return (
    <div className="grid w-full max-w-lg gap-3 rounded-2xl border bg-card p-5">
      <div>
        <p className="font-semibold">Nightly backup</p>
        <p className="text-sm text-muted-foreground">Choose when the job runs</p>
      </div>
      <CronInput defaultValue="30 2 * * 1-5" />
    </div>
  );
}
