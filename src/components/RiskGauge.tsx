"use client";

import type { RiskLevel } from "@/lib/audit-schema";

interface RiskGaugeProps {
  score: number;
  level: RiskLevel;
}

const LEVEL_STYLES: Record<
  RiskLevel,
  { stroke: string; text: string; badge: string }
> = {
  Low: {
    stroke: "#34d399",
    text: "text-emerald-300",
    badge: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  },
  Moderate: {
    stroke: "#60a5fa",
    text: "text-sky-300",
    badge: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  },
  High: {
    stroke: "#fbbf24",
    text: "text-amber-300",
    badge: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  },
  Critical: {
    stroke: "#f87171",
    text: "text-rose-300",
    badge: "border-rose-400/30 bg-rose-400/10 text-rose-300",
  },
};

export function RiskGauge({ score, level }: RiskGaugeProps) {
  const clamped = Math.max(1, Math.min(100, Math.round(score)));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 0.75; // 270 deg gauge
  const arcLength = circumference * arcFraction;
  const dashOffset = arcLength * (1 - clamped / 100);
  const style = LEVEL_STYLES[level];

  return (
    <div
      className="relative flex flex-col items-center justify-center shrink-0"
      aria-label={`Risk score ${clamped} out of 100, ${level} risk`}
    >
      <svg
        width="138"
        height="122"
        viewBox="0 0 138 122"
        className="overflow-visible"
        role="img"
        aria-hidden="true"
      >
        <g transform="translate(69, 69) rotate(135)">
          <circle
            r={radius}
            cx="0"
            cy="0"
            fill="none"
            stroke="#1c2838"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
          />
          <circle
            className="risk-arc transition-all duration-700 ease-out"
            r={radius}
            cx="0"
            cy="0"
            fill="none"
            stroke={style.stroke}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={dashOffset}
          />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-1">
        <span
          className={`text-3xl font-semibold tracking-tight tabular-nums ${style.text}`}
        >
          {clamped}
        </span>
        <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          / 100 Risk
        </span>
      </div>
      <span
        className={`-mt-2 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${style.badge}`}
      >
        {level}
      </span>
    </div>
  );
}
