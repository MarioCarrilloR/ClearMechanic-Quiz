import { Trophy } from "lucide-react";
import type { Attempt } from "@/lib/types";

const MEDALS = ["text-yellow-400", "text-slate-300", "text-amber-600"];

export function Leaderboard({ attempts }: { attempts: Attempt[] }) {
  if (attempts.length === 0) {
    return <p className="text-sm text-muted-foreground">Aún no hay participantes.</p>;
  }
  return (
    <ol className="space-y-2">
      {attempts.map((a, i) => (
        <li
          key={a.id}
          className="flex items-center gap-3 rounded-md border border-border bg-background/30 p-2.5"
        >
          <span className="flex h-7 w-7 items-center justify-center font-bold">
            {i < 3 ? <Trophy className={`h-5 w-5 ${MEDALS[i]}`} /> : i + 1}
          </span>
          <span className="min-w-0 flex-1 truncate">
            {a.participant_first_name} {a.participant_last_name}
          </span>
          <span className="font-bold text-primary">{a.total_score}</span>
        </li>
      ))}
    </ol>
  );
}
