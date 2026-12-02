"use client";

import { useEffect, useState } from "react";

const RADIUS = 26;
const LENGTH = 2 * Math.PI * RADIUS;

export function ScoreRing({ score }: { score: number }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setShown(score));
    return () => window.cancelAnimationFrame(frame);
  }, [score]);

  return (
    <span className="relative flex size-16 shrink-0 items-center justify-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={RADIUS} fill="none" strokeWidth="6" className="stroke-current opacity-20" />
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - shown / 100)}
          className="stroke-current transition-[stroke-dashoffset] duration-700 ease-out-quart motion-reduce:transition-none"
        />
      </svg>
      <span className="text-lg font-semibold tabular-nums">{score}</span>
    </span>
  );
}
