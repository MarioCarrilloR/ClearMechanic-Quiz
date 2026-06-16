"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Countdown ring. Calls onExpire once when it reaches zero, and exposes
 * the remaining milliseconds via a ref the parent reads on answer.
 */
export function Timer({
  seconds,
  onExpire,
  remainingRef,
  paused,
}: {
  seconds: number;
  onExpire: () => void;
  remainingRef: React.MutableRefObject<number>;
  paused: boolean;
}) {
  const total = seconds * 1000;
  const [remaining, setRemaining] = useState(total);
  const startRef = useRef<number>(Date.now());
  const firedRef = useRef(false);

  useEffect(() => {
    startRef.current = Date.now();
    firedRef.current = false;
    setRemaining(total);
    remainingRef.current = total;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      const left = Math.max(0, total - (Date.now() - startRef.current));
      remainingRef.current = left;
      setRemaining(left);
      if (left <= 0 && !firedRef.current) {
        firedRef.current = true;
        clearInterval(id);
        onExpire();
      }
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, total]);

  const secondsLeft = Math.ceil(remaining / 1000);
  const pct = total > 0 ? remaining / total : 0;
  const r = 26;
  const circumference = 2 * Math.PI * r;
  const color = pct > 0.5 ? "#26890c" : pct > 0.2 ? "#d89e00" : "#e21b3c";

  return (
    <div className="relative h-16 w-16">
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#ffffff20" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          style={{ transition: "stroke-dashoffset 0.1s linear" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xl font-bold">
        {secondsLeft}
      </span>
    </div>
  );
}
