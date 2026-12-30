"use client";

import type { RiskLevel } from "@/lib/audit-schema";

interface RiskGaugeProps {
  score: number;
  level: RiskLevel;
}

function signalColor(level: RiskLevel): string {
  if (level === "Critical") return "var(--signal-red)";
  if (level === "High" || level === "Moderate") return "var(--signal-amber)";
  return "var(--signal-green)";
}

/** Apple Health–inspired radial score ring matching design-reference.html. */
export function RiskGauge({ score, level }: RiskGaugeProps) {
  const clamped = Math.max(1, Math.min(100, Math.round(score)));
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const strokeColor = signalColor(level);

  return (
    <div
      className="relative flex h-16 w-16 shrink-0 items-center justify-center"
      aria-label={`Risk score ${clamped} out of 100, ${level} risk`}
    >
      <svg
        className="h-16 w-16 -rotate-90"
        viewBox="0 0 64 64"
        role="img"
        aria-hidden="true"
      >
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="var(--hairline-strong)"
          strokeWidth="5"
        />
        <circle
          className="risk-arc transition-all duration-700 ease-out"
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute font-mono text-xs font-bold tabular-nums text-[var(--ink)]">
        {clamped}
      </span>
    </div>
  );
}
