"use client";

import { memo, useEffect, useRef, useState } from "react";
import type { RiskLevel } from "@/lib/audit-schema";
import {
  POSTURE_SCORE_DURATION_MS,
  easeMechanicalSpring,
  prefersReducedMotion,
} from "@/lib/motion";

/**
 * Smoothly interpolates numeric posture score over ~450ms using the
 * mechanical spring curve cubic-bezier(0.22, 1, 0.36, 1).
 * Kept localized inside RiskGauge / PostureScoreReadout so 60fps frames
 * never trigger full-dashboard React re-renders.
 */
function useAnimatedPostureScore(
  target: number,
  durationMs = POSTURE_SCORE_DURATION_MS
): number {
  const [display, setDisplay] = useState<number>(target);
  const currentRef = useRef<number>(target);

  useEffect(() => {
    const startVal = currentRef.current;
    if (Math.abs(target - startVal) < 0.01) return;

    if (prefersReducedMotion()) {
      const id = requestAnimationFrame(() => {
        currentRef.current = target;
        setDisplay(target);
      });
      return () => cancelAnimationFrame(id);
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const rawT = Math.min(1, Math.max(0, (now - startTime) / durationMs));
      const nextVal = startVal + (target - startVal) * easeMechanicalSpring(rawT);
      currentRef.current = nextVal;
      setDisplay(nextVal);
      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

interface PostureScoreReadoutProps {
  score: number;
  level: RiskLevel;
  lockedSafe: boolean;
}

/**
 * Localized animated posture gauge + numeric readout subcomponent.
 * Isolates high-frequency requestAnimationFrame score interpolation away from AuditorDashboard.
 */
export const PostureScoreReadout = memo(function PostureScoreReadout({
  score,
  level,
  lockedSafe,
}: PostureScoreReadoutProps) {
  const animatedScore = useAnimatedPostureScore(score, POSTURE_SCORE_DURATION_MS);
  const animatedScoreDisplay = Math.max(
    1,
    Math.min(100, Math.round(animatedScore))
  );
  const animatedScoreTone = postureScoreColor(animatedScore);

  return (
    <>
      <RiskGauge score={score} animatedScore={animatedScore} level={level} />
      <div>
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
          <span
            aria-hidden="true"
            className="mechanical-spring h-1.5 w-1.5 rounded-full transition-colors duration-[220ms]"
            style={{ backgroundColor: animatedScoreTone }}
          />
          <span>{lockedSafe ? "SAFETY SCORE" : "RISK SCORE"}</span>
        </div>
        <div className="flex items-baseline gap-1">
          <span
            className="font-heading text-3xl font-bold tabular-nums"
            style={{
              color: lockedSafe ? "var(--signal-green)" : undefined,
            }}
          >
            {lockedSafe ? 94 : animatedScoreDisplay}
          </span>
          <span className="font-mono text-xs text-[var(--ink-secondary)]">
            / 100
          </span>
        </div>
      </div>
    </>
  );
});

interface RiskGaugeProps {
  score: number;
  level: RiskLevel;
  /** Optional pre-interpolated score from parent so ring & adjacent readout share a single rAF clock. */
  animatedScore?: number;
}

/** Dynamically shifts gauge stroke between Signal Red, Amber, and Signal Green as score interpolates. */
export function postureScoreColor(numericScore: number): string {
  if (numericScore >= 68) return "var(--signal-red)";
  if (numericScore >= 35) return "var(--signal-amber)";
  return "var(--signal-green)";
}

/**
 * Minimalist architectural SVG radial posture gauge.
 * Smoothly interpolates arc sweep and tabular-nums readout over ~450ms
 * with dynamic Signal Red / Amber / Signal Green color transitions and
 * full prefers-reduced-motion support.
 */
export function RiskGauge({ score, level, animatedScore }: RiskGaugeProps) {
  const [internalScore, setInternalScore] = useState<number>(score);
  const currentRef = useRef<number>(score);

  useEffect(() => {
    if (typeof animatedScore === "number") return;
    const startVal = currentRef.current;
    if (Math.abs(score - startVal) < 0.01) return;

    if (prefersReducedMotion()) {
      const id = requestAnimationFrame(() => {
        currentRef.current = score;
        setInternalScore(score);
      });
      return () => cancelAnimationFrame(id);
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const rawT = Math.min(
        1,
        Math.max(0, (now - startTime) / POSTURE_SCORE_DURATION_MS)
      );
      const nextVal = startVal + (score - startVal) * easeMechanicalSpring(rawT);
      currentRef.current = nextVal;
      setInternalScore(nextVal);
      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = score;
        setInternalScore(score);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [score, animatedScore]);

  const liveScore = typeof animatedScore === "number" ? animatedScore : internalScore;
  const clampedFloat = Math.max(1, Math.min(100, liveScore));
  const displayInt = Math.max(1, Math.min(100, Math.round(clampedFloat)));
  const targetInt = Math.max(1, Math.min(100, Math.round(score)));

  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clampedFloat / 100) * circumference;
  const strokeColor = postureScoreColor(clampedFloat);

  // Polar position for minimal leading telemetry pip on the active arc tip
  const tipAngleRad = (clampedFloat / 100) * Math.PI * 2;
  const tipX = 32 + Math.cos(tipAngleRad) * radius;
  const tipY = 32 + Math.sin(tipAngleRad) * radius;

  return (
    <div
      className="relative flex h-16 w-16 shrink-0 items-center justify-center"
      role="img"
      aria-label={`Risk score ${targetInt} out of 100, ${level} risk`}
    >
      <svg
        className="h-16 w-16 -rotate-90 overflow-visible"
        viewBox="0 0 64 64"
        aria-hidden="true"
      >
        {/* Subtle cardinal drafting ticks */}
        <g stroke="var(--hairline-strong)" strokeWidth="1" strokeOpacity="0.65">
          <line x1="32" y1="2.5" x2="32" y2="5" />
          <line x1="61.5" y1="32" x2="59" y2="32" />
          <line x1="32" y1="61.5" x2="32" y2="59" />
          <line x1="2.5" y1="32" x2="5" y2="32" />
        </g>

        {/* Recessed hairline track */}
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="var(--hairline-strong)"
          strokeOpacity="0.52"
          strokeWidth="4.5"
        />

        {/* Soft ambient posture halo matching live signal tone */}
        <circle
          className="posture-gauge-arc"
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeOpacity="0.16"
          strokeWidth="8.5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />

        {/* Crisp primary radial posture arc */}
        <circle
          className="risk-arc posture-gauge-arc"
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="4.5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />

        {/* Leading precision index node */}
        <circle
          cx={tipX}
          cy={tipY}
          r="2.2"
          fill="var(--surface)"
          stroke={strokeColor}
          strokeWidth="1.6"
          className="posture-gauge-arc"
        />
      </svg>

      <span
        aria-hidden="true"
        className="absolute font-mono text-xs font-bold tabular-nums text-[var(--ink)]"
      >
        {displayInt}
      </span>
    </div>
  );
}
