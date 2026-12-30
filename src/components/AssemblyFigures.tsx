"use client";

import React from "react";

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

interface AccessTopologyProps {
  targets: [TopologyTarget, TopologyTarget, TopologyTarget, TopologyTarget];
  isCritical: boolean;
  lockdownSimulated: boolean;
  isDark: boolean;
}

/** FIG 1 · ACCESS TOPOLOGY — exact coordinates migrated from design-reference.html. */
export function AccessTopologyFigure({
  targets,
  isCritical,
  lockdownSimulated,
  isDark,
}: AccessTopologyProps) {
  const pal = getIsoPalette(isDark);
  const effectiveCrit = isCritical && !lockdownSimulated;
  const hubColor = effectiveCrit ? pal.red : pal.green;

  const positions = [
    { x: 92, y: 58 },
    { x: 288, y: 58 },
    { x: 92, y: 196 },
    { x: 288, y: 196 },
  ];

  return (
    <svg
      className="h-auto w-full max-w-[380px]"
      viewBox="0 0 380 256"
      fill="none"
      role="img"
      aria-label="Isometric access topology connecting AI Agent hub to connected system nodes"
    >
      {/* Subtle Isometric Floor Grid */}
      <polygon
        points="190,26 350,128 190,230 30,128"
        fill="none"
        stroke={pal.stroke}
        strokeOpacity="0.08"
        strokeWidth="1"
      />
      <ellipse
        cx="190"
        cy="128"
        rx="92"
        ry="56"
        stroke={hubColor}
        strokeOpacity="0.25"
        strokeWidth="1.2"
        strokeDasharray="4 4"
        className="pulse-ring"
      />

      {/* Connectors & Node Cubes */}
      {targets.map((t, i) => {
        const pos = positions[i];
        const exposed = t.exposed && !lockdownSimulated;
        const lineCol = exposed ? pal.red : pal.green;
        const badgeFill = exposed ? pal.red : pal.green;

        return (
          <g key={`${t.short}-${i}`}>
            <line
              x1="190"
              y1="128"
              x2={pos.x}
              y2={pos.y}
              stroke={lineCol}
              strokeWidth={exposed ? 2.2 : 1.5}
              className={exposed ? "iso-flow" : undefined}
              strokeDasharray={!exposed ? "3 4" : undefined}
              opacity={!exposed ? 0.55 : 1}
            />
            <g>
              <IsoCube
                cx={pos.x}
                cy={pos.y - 10}
                w={26}
                h={14}
                topFill={pal.cardTop}
                leftFill={pal.cardLeft}
                rightFill={pal.cardRight}
                stroke={pal.stroke}
              />
              <rect
                x={pos.x - 46}
                y={pos.y + 12}
                width="92"
                height="20"
                rx="10"
                fill={pal.cardTop}
                stroke={pal.stroke}
                strokeWidth="1.2"
              />
              <circle
                cx={pos.x - 34}
                cy={pos.y + 22}
                r="3.5"
                fill={badgeFill}
              />
              <text
                x={pos.x + 4}
                y={pos.y + 25.5}
                textAnchor="middle"
                fill={pal.stroke}
                style={{
                  fontFamily: "var(--font-ui), DM Sans, sans-serif",
                  fontSize: "10.5px",
                  fontWeight: 600,
                }}
              >
                {t.short}
              </text>
            </g>
          </g>
        );
      })}

      {/* Center Isometric AI Hub */}
      <g>
        <IsoCube
          cx={190}
          cy={114}
          w={34}
          h={20}
          topFill={hubColor}
          leftFill="#1D1D1F"
          rightFill="#3A3A3E"
          stroke={pal.stroke}
        />
        <rect x="152" y="144" width="76" height="22" rx="11" fill={pal.stroke} />
        <text
          x="190"
          y="158.5"
          textAnchor="middle"
          fill={pal.badgeText}
          style={{
            fontFamily: "var(--font-mono), Geist Mono, monospace",
            fontSize: "10px",
            fontWeight: 700,
          }}
        >
          AI AGENT
        </text>
      </g>
    </svg>
  );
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
      <svg
        className="h-40 w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-birch)]"
        viewBox="0 0 320 160"
        fill="none"
        aria-hidden="true"
      >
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
        <text
          x="82"
          y="114"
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
        <text
          x="236"
          y="114"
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
    );
  }

  if (index === 1) {
    return (
      <svg
        className="h-40 w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-birch)]"
        viewBox="0 0 320 160"
        fill="none"
        aria-hidden="true"
      >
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
        <text
          x="80"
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
        <text
          x="234"
          y="76"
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
        <text
          x="234"
          y="140"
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
    );
  }

  return (
    <svg
      className="h-40 w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-birch)]"
      viewBox="0 0 320 160"
      fill="none"
      aria-hidden="true"
    >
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
      <text
        x="74"
        y="114"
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
          <text
            x="248"
            y="114"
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
          <circle cx="160" cy="76" r="10" fill={pal.green} />
          <path
            d="M156 76l3 3 5-5"
            stroke="#FFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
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
          <text
            x="248"
            y="114"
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
    <div className="birch-panel flex w-full items-center justify-center p-4">
      <svg
        className="h-56 w-56"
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

        <polygon
          points={`120,${120 - p0} ${120 + p1},120 120,${120 + p2} ${120 - p3},120`}
          fill={polyStroke}
          fillOpacity="0.16"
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
    <svg
      className="h-16 w-28 shrink-0 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-1.5"
      viewBox="0 0 128 72"
      fill="none"
      role="img"
      aria-label={
        effectiveSafe
          ? "Trimmed least-privilege key with one minimal tooth"
          : "Over-privileged master key with four excessive teeth"
      }
    >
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
    </svg>
  );
}
