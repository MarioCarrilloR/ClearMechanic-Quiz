import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Score for one question: 0..1000, proportional to remaining time. */
export function computeScore(
  isCorrect: boolean,
  remainingMs: number,
  timeLimitSeconds: number
): number {
  if (!isCorrect || timeLimitSeconds <= 0) return 0;
  const limitMs = timeLimitSeconds * 1000;
  const clamped = Math.max(0, Math.min(remainingMs, limitMs));
  return Math.round(1000 * (clamped / limitMs));
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("es", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatSeconds(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}m ${s}s`;
}

export const TIME_LIMIT_OPTIONS = [10, 20, 30, 60, 90, 120] as const;
