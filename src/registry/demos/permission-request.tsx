import { PermissionRequest } from "@/registry/ui/permission-request";

export default function PermissionRequestDemo() {
  return (
    <PermissionRequest
      className="max-w-md"
      agent="Research agent"
      permission="Read files in /reports"
      reason="To pull last quarter's numbers into the summary."
      scope={["/reports/*.csv (read only)", "No network access", "No other folders"]}
    />
  );
}
