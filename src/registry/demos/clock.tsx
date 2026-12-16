import { Clock } from "@/registry/ui/clock";

export default function ClockDemo() {
  return (
    <div className="flex flex-wrap justify-center gap-6">
      <Clock label="San Francisco" timeZone="America/Los_Angeles" size={120} />
      <Clock label="New York" timeZone="America/New_York" size={120} />
      <Clock label="London" timeZone="Europe/London" size={120} />
      <Clock label="Tokyo" timeZone="Asia/Tokyo" size={120} />
    </div>
  );
}
