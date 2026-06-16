import { cn } from "@/lib/utils";

/** ClearMechanic Quiz wordmark. */
export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 font-extrabold tracking-tight", className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        CM
      </span>
      <span>
        ClearMechanic <span className="text-primary">Quiz</span>
      </span>
    </div>
  );
}
