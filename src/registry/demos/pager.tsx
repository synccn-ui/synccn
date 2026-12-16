import { Pager } from "@/registry/ui/pager";

export default function PagerDemo() {
  return <Pager className="max-w-2xl" prev={{ title: "Installation", href: "#installation" }} next={{ title: "Theming", href: "#theming" }} />;
}
