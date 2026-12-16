"use client";

import { useState } from "react";
import { Briefcase, Code2, Megaphone, Palette, Server, Sparkles, UserPlus, Users } from "lucide-react";
import { OrgChart, type OrgNode } from "@/registry/ui/org-chart";

const I = (Icon: typeof Users) => <Icon className="size-4" />;
const ROOT: OrgNode = {
  id: "ceo",
  title: "Founder",
  subtitle: "synccn",
  avatar: "s",
  tone: "highlight",
  children: [
    {
      id: "eng",
      title: "Engineering",
      subtitle: "12 people",
      avatar: I(Code2),
      children: [
        { id: "fe", title: "Frontend", subtitle: "5 people", avatar: I(Sparkles) },
        { id: "be", title: "Platform", subtitle: "4 people", avatar: I(Server) },
        { id: "hire", title: "Open role", subtitle: "Design engineer", avatar: I(UserPlus), tone: "muted" },
      ],
    },
    { id: "design", title: "Design", subtitle: "3 people", avatar: I(Palette), children: [{ id: "brand", title: "Brand", subtitle: "1 person", avatar: I(Palette) }] },
    { id: "gtm", title: "Go to market", subtitle: "6 people", avatar: I(Megaphone), children: [{ id: "sales", title: "Sales", subtitle: "3 people", avatar: I(Briefcase) }, { id: "community", title: "Community", subtitle: "2 people", avatar: I(Users) }] },
  ],
};

export default function OrgChartDemo() {
  const [sel, setSel] = useState<string | null>(null);
  return (
    <div className="grid w-full gap-2">
      <OrgChart root={ROOT} onSelect={(n) => setSel(n.title)} defaultCollapsed={["gtm"]} />
      <p className="text-center text-[13px] text-muted-foreground" aria-live="polite">
        {sel ? `Selected: ${sel}` : "Click a card, or the count under it to expand"}
      </p>
    </div>
  );
}
