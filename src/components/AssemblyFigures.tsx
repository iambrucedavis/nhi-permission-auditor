"use client";

import React from "react";
export { AccessTopology3D as AccessTopologyFigure } from "./AccessTopology3D";
export { SafetyDimensions3D } from "./SafetyDimensions3D";
export { ContainmentChamber3D } from "./ContainmentChamber3D";

interface IsoCubeProps {
  cx: number;
  cy: number;
  w: number;
  h: number;
  topFill: string;
  leftFill: string;
  rightFill: string;
  stroke: string;
}

/** Exact isometric cube helper from design-reference.html (dx = w * 0.86, dy = w * 0.5). */
function IsoCube({
  cx,
  cy,
  w,
  h,
  topFill,
  leftFill,
  rightFill,
  stroke,
}: IsoCubeProps) {
  const dx = w * 0.86;
  const dy = w * 0.5;
  const topPts = `${cx},${cy - dy} ${cx + dx},${cy} ${cx},${cy + dy} ${cx - dx},${cy}`;
  const leftPts = `${cx - dx},${cy} ${cx},${cy + dy} ${cx},${cy + dy + h} ${cx - dx},${cy + h}`;
  const rightPts = `${cx},${cy + dy} ${cx + dx},${cy} ${cx + dx},${cy + h} ${cx},${cy + dy + h}`;

  return (
    <>
      <polygon
        points={leftPts}
        fill={leftFill}
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polygon
        points={rightPts}
        fill={rightFill}
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polygon
        points={topPts}
        fill={topFill}
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </>
  );
}

function getIsoPalette(isDark: boolean) {
  return {
    stroke: isDark ? "#F5F5F7" : "#1D1D1F",
    cardTop: isDark ? "#2C2C30" : "#FFFFFF",
    cardLeft: isDark ? "#222226" : "#EFECE6",
    cardRight: isDark ? "#1A1A1D" : "#E3DFD5",
    seqTop: isDark ? "#2E2E32" : "#FFFFFF",
    seqLeft: isDark ? "#232327" : "#F2EFE9",
    seqRight: isDark ? "#1B1B1E" : "#E5E1D8",
    red: isDark ? "#FF453A" : "#D93829",
    green: isDark ? "#32D74B" : "#247A4B",
    badgeText: isDark ? "#121214" : "#FFFFFF",
  };
}

export interface TopologyTarget {
  short: string;
  exposed: boolean;
}

interface SequenceIllustrationProps {
  index: 0 | 1 | 2;
  isCritical: boolean;
  isDark: boolean;
}

/** FIG 2 · SEQUENCE DIAGRAM panel illustration — exact coordinates from design-reference.html. */
export function SequenceIllustration({
  index,
  isCritical,
  isDark,
}: SequenceIllustrationProps) {
  const pal = getIsoPalette(isDark);
  const signal = isCritical ? pal.red : pal.green;

  if (index === 0) {
    return (
      <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--surface-birch)] p-1">
        <svg
          className="h-40 w-full overflow-visible rounded-[10px] bg-[var(--surface-birch)]"
          viewBox="0 0 320 160"
          fill="none"
          aria-hidden="true"
        >
          <g className="graphic-hover-a svg-cast-shadow-soft">
            <IsoCube
              cx={82}
              cy={74}
              w={28}
              h={16}
              topFill={pal.seqTop}
              leftFill={pal.seqLeft}
              rightFill={pal.seqRight}
              stroke={pal.stroke}
            />
          </g>
          <text
            x="82"
            y="116"
            textAnchor="middle"
            fill={pal.stroke}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "9.5px",
              fontWeight: 600,
            }}
          >
            {isCritical ? "UNTRUSTED INPUT" : "VERIFIED QUERY"}
          </text>

          <path
            d="M118 76 L194 76"
            stroke={signal}
            strokeWidth="2.2"
            className="iso-flow"
          />
          <polygon points="192,71 202,76 192,81" fill={signal} />

          <g className="graphic-hover-b svg-cast-shadow">
            <IsoCube
              cx={236}
              cy={72}
              w={32}
              h={18}
              topFill={signal}
              leftFill={pal.seqLeft}
              rightFill={pal.seqRight}
              stroke={pal.stroke}
            />
          </g>
          <text
            x="236"
            y="116"
            textAnchor="middle"
            fill={pal.stroke}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "9.5px",
              fontWeight: 600,
            }}
          >
            AI AGENT UNIT
          </text>
        </svg>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--surface-birch)] p-1">
        <svg
          className="h-40 w-full overflow-visible rounded-[10px] bg-[var(--surface-birch)]"
          viewBox="0 0 320 160"
          fill="none"
          aria-hidden="true"
        >
          <g className="graphic-hover-b svg-cast-shadow">
            <IsoCube
              cx={80}
              cy={74}
              w={30}
              h={18}
              topFill={signal}
              leftFill={pal.seqLeft}
              rightFill={pal.seqRight}
              stroke={pal.stroke}
            />
          </g>
          <text
            x="80"
            y="118"
            textAnchor="middle"
            fill={pal.stroke}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "9.5px",
              fontWeight: 600,
            }}
          >
            AI AGENT UNIT
          </text>

          <path
            d="M116 64 L196 46"
            stroke={signal}
            strokeWidth="2"
            className="iso-flow"
          />
          <path
            d="M116 84 L196 102"
            stroke={isCritical ? signal : pal.stroke}
            strokeOpacity={isCritical ? 1 : 0.25}
            strokeWidth="2"
            className={isCritical ? "iso-flow" : undefined}
            strokeDasharray={!isCritical ? "3 3" : undefined}
          />

          <g className="graphic-hover-a svg-cast-shadow-soft">
            <IsoCube
              cx={234}
              cy={38}
              w={24}
              h={12}
              topFill={isCritical ? signal : pal.green}
              leftFill={pal.seqLeft}
              rightFill={pal.seqRight}
              stroke={pal.stroke}
            />
          </g>
          <text
            x="234"
            y="77"
            textAnchor="middle"
            fill={pal.stroke}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "9px",
              fontWeight: 600,
            }}
          >
            {isCritical ? "ALL DATA OPEN" : "KB ONLY"}
          </text>

          <g className="graphic-hover-c svg-cast-shadow-soft">
            <IsoCube
              cx={234}
              cy={102}
              w={24}
              h={12}
              topFill={isCritical ? signal : pal.seqTop}
              leftFill={pal.seqLeft}
              rightFill={pal.seqRight}
              stroke={pal.stroke}
            />
          </g>
          <text
            x="234"
            y="141"
            textAnchor="middle"
            fill={pal.stroke}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "9px",
              fontWeight: 600,
            }}
          >
            {isCritical ? "PRIVILEGED DB" : "VAULT LOCKED"}
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--surface-birch)] p-1">
      <svg
        className="h-40 w-full overflow-visible rounded-[10px] bg-[var(--surface-birch)]"
        viewBox="0 0 320 160"
        fill="none"
        aria-hidden="true"
      >
        <g className="graphic-hover-a svg-cast-shadow-soft">
          <IsoCube
            cx={74}
            cy={74}
            w={28}
            h={16}
            topFill={pal.seqTop}
            leftFill={pal.seqLeft}
            rightFill={pal.seqRight}
            stroke={pal.stroke}
          />
        </g>
        <text
          x="74"
          y="116"
          textAnchor="middle"
          fill={pal.stroke}
          style={{
            fontFamily: "var(--font-mono), Geist Mono, monospace",
            fontSize: "9.5px",
            fontWeight: 600,
          }}
        >
          INTERNAL
        </text>

        {/* Perimeter Boundary Plane */}
        <line
          x1="160"
          y1="22"
          x2="160"
          y2="138"
          stroke={isCritical ? pal.red : pal.green}
          strokeWidth="2.5"
          strokeDasharray={isCritical ? "6 5" : undefined}
        />
        <text
          x="160"
          y="15"
          textAnchor="middle"
          fill={pal.stroke}
          style={{
            fontFamily: "var(--font-mono), Geist Mono, monospace",
            fontSize: "8.5px",
            fontWeight: 700,
          }}
        >
          PERIMETER
        </text>

        {isCritical ? (
          <>
            <path
              d="M108 76 L210 76"
              stroke={pal.red}
              strokeWidth="2.4"
              className="iso-flow"
            />
            <polygon points="208,71 218,76 208,81" fill={pal.red} />
            <g className="graphic-hover-c svg-cast-shadow">
              <IsoCube
                cx={248}
                cy={74}
                w={28}
                h={16}
                topFill={pal.red}
                leftFill={pal.seqLeft}
                rightFill={pal.seqRight}
                stroke={pal.stroke}
              />
            </g>
            <text
              x="248"
              y="116"
              textAnchor="middle"
              fill={pal.red}
              style={{
                fontFamily: "var(--font-mono), Geist Mono, monospace",
                fontSize: "9.5px",
                fontWeight: 700,
              }}
            >
              EXTERNAL EXIT
            </text>
          </>
        ) : (
          <>
            <path d="M108 76 L152 76" stroke={pal.green} strokeWidth="2.2" />
            <g className="svg-cast-shadow-soft">
              <circle cx="160" cy="76" r="10" fill={pal.green} />
              <path
                d="M156 76l3 3 5-5"
                stroke="#FFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            <g className="graphic-hover-c svg-cast-shadow-soft">
              <IsoCube
                cx={248}
                cy={74}
                w={28}
                h={16}
                topFill={pal.seqTop}
                leftFill={pal.seqLeft}
                rightFill={pal.seqRight}
                stroke={pal.stroke}
              />
            </g>
            <text
              x="248"
              y="116"
              textAnchor="middle"
              fill={pal.green}
              style={{
                fontFamily: "var(--font-mono), Geist Mono, monospace",
                fontSize: "9.5px",
                fontWeight: 700,
              }}
            >
              EGRESS BLOCKED
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

export interface RadarPillar {
  label: string;
  riskScore: number; // 0..100 (smaller = safer, green target ring = r 24)
}

interface PostureRadarProps {
  pillars: [RadarPillar, RadarPillar, RadarPillar, RadarPillar];
  isCritical: boolean;
  lockdownSimulated: boolean;
}

/** FIG 4 · POSTURE TELEMETRY — exact circular radar polygon from design-reference.html. */
export function PostureRadarFigure({
  pillars,
  isCritical,
  lockdownSimulated,
}: PostureRadarProps) {
  const effectiveCrit = isCritical && !lockdownSimulated;
  const polyStroke = effectiveCrit ? "var(--signal-red)" : "var(--signal-green)";

  const radii = pillars.map((p) => (Math.max(8, Math.min(100, p.riskScore)) / 100) * 80);
  const [p0, p1, p2, p3] = radii;

  return (
    <div className="floating-plinth flex w-full items-center justify-center bg-[var(--surface-birch)] p-4">
      <svg
        className="h-56 w-56 overflow-visible"
        viewBox="0 0 240 240"
        fill="none"
        role="img"
        aria-label="4-axis posture telemetry radar chart plotted against safe target ring"
      >
        <circle cx="120" cy="120" r="80" stroke="var(--hairline-strong)" strokeWidth="1" />
        <circle cx="120" cy="120" r="52" stroke="var(--hairline-strong)" strokeWidth="1" />
        {/* Dashed green safe target ring (inner = lowest risk!) */}
        <circle
          cx="120"
          cy="120"
          r="24"
          fill="var(--signal-green)"
          fillOpacity="0.09"
          stroke="var(--signal-green)"
          strokeWidth="2.2"
          strokeDasharray="3.5 2.5"
        />
        <line x1="120" y1="32" x2="120" y2="208" stroke="var(--hairline)" strokeWidth="1" />
        <line x1="32" y1="120" x2="208" y2="120" stroke="var(--hairline)" strokeWidth="1" />

        <g className="graphic-hover-b svg-cast-shadow-soft">
          <polygon
            points={`120,${120 - p0} ${120 + p1},120 120,${120 + p2} ${120 - p3},120`}
            fill={polyStroke}
            fillOpacity="0.18"
            stroke={polyStroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
            className="iso-transition transition-all duration-500"
          />

          <circle
            cx="120"
            cy={120 - p0}
            r="4"
            fill={polyStroke}
            className="iso-transition transition-all duration-500"
          />
          <circle
            cx={120 + p1}
            cy="120"
            r="4"
            fill={polyStroke}
            className="iso-transition transition-all duration-500"
          />
          <circle
            cx="120"
            cy={120 + p2}
            r="4"
            fill={polyStroke}
            className="iso-transition transition-all duration-500"
          />
          <circle
            cx={120 - p3}
            cy="120"
            r="4"
            fill={polyStroke}
            className="iso-transition transition-all duration-500"
          />
        </g>

        <text
          x="120"
          y="20"
          textAnchor="middle"
          fill="var(--ink-birch-secondary)"
          style={{
            fontFamily: "var(--font-mono), Geist Mono, monospace",
            fontSize: "10px",
            fontWeight: 600,
          }}
        >
          REACH
        </text>
        <text
          x="234"
          y="124"
          textAnchor="end"
          fill="var(--ink-birch-secondary)"
          style={{
            fontFamily: "var(--font-mono), Geist Mono, monospace",
            fontSize: "10px",
            fontWeight: 600,
          }}
        >
          KEYS
        </text>
        <text
          x="120"
          y="228"
          textAnchor="middle"
          fill="var(--ink-birch-secondary)"
          style={{
            fontFamily: "var(--font-mono), Geist Mono, monospace",
            fontSize: "10px",
            fontWeight: 600,
          }}
        >
          EXIT
        </text>
        <text
          x="6"
          y="124"
          textAnchor="start"
          fill="var(--ink-birch-secondary)"
          style={{
            fontFamily: "var(--font-mono), Geist Mono, monospace",
            fontSize: "10px",
            fontWeight: 600,
          }}
        >
          CHECK
        </text>
      </svg>
    </div>
  );
}

interface KeyShavingBannerProps {
  effectiveSafe: boolean;
}

/** FIG 5 · LEAST-PRIVILEGE FIX key-shaving silhouette — exact geometry from design-reference.html. */
export function KeyShavingGraphic({ effectiveSafe }: KeyShavingBannerProps) {
  const activeColor = effectiveSafe ? "var(--signal-green)" : "var(--signal-red)";

  return (
    <div className="floating-plinth shrink-0 p-2">
      <svg
        className="h-16 w-28 overflow-visible"
        viewBox="0 0 128 72"
        fill="none"
        role="img"
        aria-label={
          effectiveSafe
            ? "Trimmed least-privilege key with one minimal tooth"
            : "Over-privileged master key with four excessive teeth"
        }
      >
        <g className="graphic-hover-a svg-cast-shadow-soft">
          <circle
            cx="26"
            cy="36"
            r="13"
            fill={activeColor}
            fillOpacity="0.18"
            stroke={activeColor}
            strokeWidth="2"
            className="iso-transition transition-all duration-300"
          />
          <circle
            cx="26"
            cy="36"
            r="4"
            fill="var(--surface)"
            stroke={activeColor}
            strokeWidth="1.8"
          />
          <rect
            x="39"
            y="32"
            width="72"
            height="8"
            rx="4"
            fill={activeColor}
            className="iso-transition transition-all duration-300"
          />
          {effectiveSafe ? (
            <rect
              x="94"
              y="40"
              width="10"
              height="10"
              rx="2"
              fill="var(--signal-green)"
            />
          ) : (
            <>
              <rect x="52" y="40" width="8" height="14" rx="1.5" fill="var(--signal-red)" />
              <rect x="66" y="40" width="8" height="18" rx="1.5" fill="var(--signal-red)" />
              <rect x="80" y="40" width="8" height="14" rx="1.5" fill="var(--signal-red)" />
              <rect x="94" y="40" width="8" height="16" rx="1.5" fill="var(--signal-red)" />
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
