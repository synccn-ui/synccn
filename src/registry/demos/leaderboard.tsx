import { Leaderboard } from "@/registry/ui/leaderboard";

const TEAMS = ["Atlas", "Nimbus", "Orbit", "Quartz", "Harbor", "Juniper", "Comet", "Delta", "Ember", "Fjord", "Granite", "Helix"];

export default function LeaderboardDemo() {
  return (
    <div className="grid w-full max-w-md gap-3 rounded-2xl border bg-card p-4">
      <div className="flex items-baseline justify-between px-1">
        <p className="font-semibold">Most components shipped</p>
        <p className="text-xs text-muted-foreground">This quarter</p>
      </div>
      <Leaderboard
        limit={5}
        entries={TEAMS.map((t, i) => ({
          id: t,
          name: `Team ${t}`,
          avatar: t[0],
          score: Math.round(980 - i * 63 + ((i * 37) % 50)),
          change: [2, -1, 0, 3, -2, 1, 0, -1, 2, 0, -3, 1][i],
          you: t === "Granite",
        }))}
      />
    </div>
  );
}
