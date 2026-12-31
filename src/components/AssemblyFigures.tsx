"use client";

import React, { memo, useId, useState } from "react";
import dynamic from "next/dynamic";
export { RiskGauge as PostureArcGauge, postureScoreColor } from "./RiskGauge";

interface Stage3DSkeletonProps {
  figureStamp: string;
  subtitle: string;
}

/**
 * Architectural CAD glass-bezel loading skeleton with exact 340px height
 * matching AccessTopology3D, SafetyDimensions3D, and ContainmentChamber3D (CLS = 0).
 */
export function Stage3DSkeleton({ figureStamp, subtitle }: Stage3DSkeletonProps) {
  return (
    <div
      role="status"
      aria-label={`Loading ${figureStamp}`}
      className="floating-plinth glassbox-chamber-viewport relative flex h-[340px] min-h-[340px] w-full items-center justify-center overflow-hidden bg-[var(--surface-birch)] select-none"
    >
      <div
        aria-hidden="true"
        className="arch-drafting-stage-grid pointer-events-none absolute inset-0 rounded-[17px]"
      />
      <GlassboxViewportOverlay
        figureStamp={figureStamp}
        scaleStamp="CAD-VIEW // 1:1"
        xrayMode={false}
      />
      <div className="relative z-10 flex flex-col items-center gap-3 px-4 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--hairline-strong)] bg-[var(--surface)]/80 shadow-xs backdrop-blur-xs motion-safe:animate-pulse">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="h-8 w-8 text-[var(--ink-secondary)]"
          >
            <polygon
              points="16,3 27.5,9.5 27.5,22.5 16,29 4.5,22.5 4.5,9.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeDasharray="3 2"
            />
            <path
              d="M4.5 9.5L16 16M27.5 9.5L16 16M16 16V29"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeOpacity="0.55"
            />
          </svg>
        </div>
        <div className="space-y-0.5">
          <div className="font-mono text-[10px] font-bold tracking-[0.08em] text-[var(--ink)] uppercase">
            INITIALIZING 3D STAGE
          </div>
          <div className="font-mono text-[9.5px] tracking-[0.05em] text-[var(--ink-secondary)] uppercase">
            {subtitle}
          </div>
        </div>
      </div>
    </div>
  );
}

export const AccessTopologyFigure = dynamic(
  () => import("./AccessTopology3D").then((m) => m.AccessTopology3D),
  {
    ssr: false,
    loading: () => (
      <Stage3DSkeleton
        figureStamp="FIG 01 · TOPOLOGY"
        subtitle="WEBGL ACCESS TOPOLOGY"
      />
    ),
  }
);

export const SafetyDimensions3D = dynamic(
  () => import("./SafetyDimensions3D").then((m) => m.SafetyDimensions3D),
  {
    ssr: false,
    loading: () => (
      <Stage3DSkeleton
        figureStamp="FIG 04 · CORE"
        subtitle="WEBGL CONTAINMENT CORE"
      />
    ),
  }
);

export const ContainmentChamber3D = dynamic(
  () => import("./ContainmentChamber3D").then((m) => m.ContainmentChamber3D),
  {
    ssr: false,
    loading: () => (
      <Stage3DSkeleton
        figureStamp="FIG 03 · CHAMBER"
        subtitle="WEBGL CONTAINMENT CHAMBER"
      />
    ),
  }
);

interface StageOrbitXRayControlsProps {
  xrayMode: boolean;
  onToggleXRay: () => void;
  isDragging: boolean;
  figureLabel: string;
}

/**
 * Shared architectural corner overlay bar placing the sleek X-RAY CAD wireframe
 * micro-toggle right beside the DRAG TO ORBIT pill on every 3D plinth stage.
 */
export function StageOrbitXRayControls({
  xrayMode,
  onToggleXRay,
  isDragging,
  figureLabel,
}: StageOrbitXRayControlsProps) {
  return (
    <div className="absolute top-2.5 right-2.5 z-[155] flex items-center gap-1.5">
      <button
        type="button"
        aria-pressed={xrayMode}
        aria-label={`Toggle X-RAY architectural CAD wireframe mode on ${figureLabel}`}
        data-active={xrayMode ? "true" : "false"}
        data-xray-state={xrayMode ? "on" : "off"}
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onToggleXRay();
        }}
        className="frosted-control-pill xray-toggle-pill inline-flex cursor-pointer items-center gap-1.5 backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-[1px]"
          style={{
            backgroundColor: xrayMode
              ? "var(--xray-accent)"
              : "var(--ink-secondary)",
          }}
        />
        <span>X-RAY</span>
      </button>

      <div
        data-active={isDragging ? "true" : "false"}
        className="frosted-control-pill pointer-events-none inline-flex items-center gap-1.5 backdrop-blur-md"
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{
            backgroundColor: isDragging
              ? "var(--signal-green)"
              : "var(--ink-secondary)",
          }}
        />
        <span className="hidden sm:inline">DRAG TO ORBIT</span>
        <span className="sm:hidden">ORBIT</span>
      </div>
    </div>
  );
}

interface XRayTelemetryChipProps {
  ttlText: string;
  pathText: string;
  isSafe: boolean;
}

/**
 * Compact frosted CAD wireframe readout revealed inside 3D stages when X-RAY
 * mode is active, exposing internal token TTL and privilege routing paths.
 */
export function XRayTelemetryChip({
  ttlText,
  pathText,
  isSafe,
}: XRayTelemetryChipProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="frosted-control-pill xray-telemetry-chip pointer-events-none absolute bottom-2.5 left-3.5 z-[152] inline-flex max-w-[calc(100%-148px)] items-center gap-1.5 truncate backdrop-blur-md"
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-[1px]"
        style={{
          backgroundColor: isSafe ? "var(--signal-green)" : "var(--xray-accent)",
        }}
      />
      <span className="shrink-0 font-bold" style={{ color: "var(--xray-text)" }}>
        {ttlText}
      </span>
      <span aria-hidden="true" className="hidden opacity-45 md:inline">
        ·
      </span>
      <span className="hidden truncate md:inline">{pathText}</span>
    </div>
  );
}

interface GlassboxViewportOverlayProps {
  /** Compact Geist Mono figure identifier (e.g. "FIG 01 · TOPOLOGY") */
  figureStamp: string;
  /** Compact scale/projection stamp (e.g. "CAD-VIEW // 1:1") */
  scaleStamp?: string;
  xrayMode: boolean;
  /** When true, offsets the top-left stamp beneath an existing top-left connector pill */
  offsetTopLeft?: boolean;
  /** When true, hides bottom-right stamp so centered replay banner remains uncluttered */
  hideBottomRight?: boolean;
}

function CrosshairTick({
  positionClass,
  xrayMode,
}: {
  positionClass: string;
  xrayMode: boolean;
}) {
  return (
    <svg
      viewBox="0 0 11 11"
      fill="none"
      aria-hidden="true"
      data-xray={xrayMode ? "true" : "false"}
      className={`cad-crosshair ${positionClass}`}
    >
      <path
        d="M5.5 1V10M1 5.5H10"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="square"
      />
    </svg>
  );
}

/**
 * Shared Architectural Glass & CAD Blueprint registration layer for 3D inspection viewports:
 * 4 subtle `+` corner crosshairs + compact Geist Mono blueprint coordinate stamps.
 */
export function GlassboxViewportOverlay({
  figureStamp,
  scaleStamp = "CAD-VIEW // 1:1",
  xrayMode,
  offsetTopLeft = false,
  hideBottomRight = false,
}: GlassboxViewportOverlayProps) {
  return (
    <>
      <CrosshairTick positionClass="top-1.5 left-1.5" xrayMode={xrayMode} />
      <CrosshairTick positionClass="top-1.5 right-1.5" xrayMode={xrayMode} />
      <CrosshairTick positionClass="bottom-1.5 left-1.5" xrayMode={xrayMode} />
      <CrosshairTick positionClass="bottom-1.5 right-1.5" xrayMode={xrayMode} />

      {/* Top-Left Blueprint Coordinate Stamp */}
      <div
        aria-hidden="true"
        data-xray={xrayMode ? "true" : "false"}
        className={`cad-blueprint-stamp pointer-events-none absolute left-3.5 z-[146] inline-flex items-center gap-1.5 ${
          offsetTopLeft ? "top-[38px]" : "top-3"
        }`}
      >
        <span>{figureStamp}</span>
      </div>

      {/* Bottom-Right Blueprint Scale / Optical X-Ray Stamp */}
      {!hideBottomRight && (
        <div
          aria-hidden="true"
          data-xray={xrayMode ? "true" : "false"}
          className="cad-blueprint-stamp pointer-events-none absolute right-3.5 bottom-2.5 z-[146] inline-flex items-center gap-1.5"
        >
          {xrayMode && (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-[1px]"
              style={{ backgroundColor: "var(--xray-accent)" }}
            />
          )}
          <span>{xrayMode ? "OPTICAL X-RAY" : scaleStamp}</span>
        </div>
      )}
    </>
  );
}

interface CadPalette {
  top: string;
  left: string;
  right: string;
  edge: string;
  rimHighlight: string;
  shadow: string;
  labelInk: string;
  red: string;
  redGlow: string;
  redWire: string;
  green: string;
  greenGlow: string;
  greenWire: string;
  rail: string;
  socketBg: string;
}

function getCadPalette(isDark: boolean): CadPalette {
  return {
    top: isDark ? "#24242C" : "#FFFFFF",
    left: isDark ? "#1C1C22" : "#EAE8E1",
    right: isDark ? "#141418" : "#D6D2C8",
    edge: isDark ? "rgba(255, 255, 255, 0.16)" : "rgba(17, 17, 19, 0.2)",
    rimHighlight: isDark ? "rgba(255, 255, 255, 0.48)" : "rgba(255, 255, 255, 0.98)",
    shadow: isDark ? "rgba(0, 0, 0, 0.68)" : "rgba(17, 17, 19, 0.16)",
    labelInk: isDark ? "#D4D4D8" : "#27272A",
    red: "#DC2626",
    redGlow: "rgba(220, 38, 38, 0.36)",
    redWire: "rgba(220, 38, 38, 0.28)",
    green: "#16A34A",
    greenGlow: "rgba(22, 163, 74, 0.34)",
    greenWire: "rgba(22, 163, 74, 0.32)",
    rail: isDark ? "rgba(255, 255, 255, 0.16)" : "rgba(17, 17, 19, 0.16)",
    socketBg: isDark ? "#101014" : "#E5E2D9",
  };
}

interface CadIsoModuleProps {
  id: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  pal: CadPalette;
  isDark: boolean;
  /** Shows recessed core cap and vertical 4-corner ghost wireframe containment columns */
  hasCore?: boolean;
  /** True = Signal Red exposed core + raised ghost wireframe; False = Signal Green retracted core */
  isExposed?: boolean;
  /** Optional ghost wireframe column height when exposed */
  wireHeight?: number;
  ariaLabel: string;
  active: boolean;
  onSelect: (id: string | null) => void;
}

/**
 * 30° Multi-Faceted Architectural CAD Isometric Plinth
 * Matches SafetyDimensions3D.tsx lighting, shaded faces, recessed glowing core cap,
 * 4-corner vertical wireframe ghost columns, cast floor shadow, and hover elevation.
 */
function CadIsoModule({
  id,
  cx,
  cy,
  w,
  h,
  pal,
  isDark,
  hasCore = false,
  isExposed = false,
  wireHeight = 28,
  ariaLabel,
  active,
  onSelect,
}: CadIsoModuleProps) {
  const dx = w * 0.866;
  const dy = w * 0.5;

  // Plinth top diamond corners (N, E, S, W)
  const nX = cx;
  const nY = cy - dy;
  const eX = cx + dx;
  const eY = cy;
  const sX = cx;
  const sY = cy + dy;
  const wX = cx - dx;
  const wY = cy;

  const topPts = `${nX},${nY} ${eX},${eY} ${sX},${sY} ${wX},${wY}`;
  const leftPts = `${wX},${wY} ${sX},${sY} ${sX},${sY + h} ${wX},${wY + h}`;
  const rightPts = `${sX},${sY} ${eX},${eY} ${eX},${eY + h} ${sX},${sY + h}`;

  // Ground cast shadow diamond slightly offset beneath base
  const shY = h + 4;
  const shadowPts = `${nX},${nY + shY} ${eX + 3},${eY + shY + 1} ${sX + 2},${sY + shY + 2} ${wX - 1},${wY + shY + 1}`;

  // Focus ring diamond slightly expanded
  const fDx = dx + 4;
  const fDy = dy + 2.4;
  const focusPts = `${cx},${cy - fDy} ${cx + fDx},${cy} ${cx},${cy + fDy} ${cx - fDx},${cy}`;

  // Recessed core socket & glowing cap geometry (inset to 54% of plinth top)
  const cDx = dx * 0.52;
  const cDy = dy * 0.52;
  const socketPts = `${cx},${cy - cDy} ${cx + cDx},${cy} ${cx},${cy + cDy} ${cx - cDx},${cy}`;

  // Raised core cap thickness (retracts cleanly in safe/locked-down state)
  const capLift = isExposed ? 5.5 : 1.5;
  const capColor = isExposed ? pal.red : pal.green;
  const capSideLeft = isExposed ? "#B91C1C" : "#15803D";
  const capSideRight = isExposed ? "#991B1B" : "#166534";
  const capGlow = isExposed ? pal.redGlow : pal.greenGlow;
  const capTopPts = `${cx},${cy - cDy - capLift} ${cx + cDx},${cy - capLift} ${cx},${cy + cDy - capLift} ${cx - cDx},${cy - capLift}`;
  const capLeftPts = `${cx - cDx},${cy - capLift} ${cx},${cy + cDy - capLift} ${cx},${cy + cDy} ${cx - cDx},${cy}`;
  const capRightPts = `${cx},${cy + cDy - capLift} ${cx + cDx},${cy - capLift} ${cx + cDx},${cy} ${cx},${cy + cDy}`;
  const capSpecPts = `${cx - cDx * 0.6},${cy - capLift - cDy * 0.15} ${cx},${cy - cDy * 0.72 - capLift} ${cx + cDx * 0.6},${cy - capLift - cDy * 0.15}`;

  // 4-corner translucent wireframe ghost cage rising from plinth corners
  const activeWireH = isExposed ? wireHeight : 8;
  const wireStroke = isExposed ? pal.redWire : pal.greenWire;
  const wireCapPts = `${nX},${nY - activeWireH} ${eX},${eY - activeWireH} ${sX},${sY - activeWireH} ${wX},${wY - activeWireH}`;

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      data-active={active ? "true" : "false"}
      className="cad-iso-node"
      onMouseEnter={() => onSelect(id)}
      onMouseLeave={() => onSelect(null)}
      onFocus={() => onSelect(id)}
      onBlur={() => onSelect(null)}
    >
      {/* Anchored Cast Floor Shadow */}
      <polygon
        points={shadowPts}
        fill={pal.shadow}
        className="cad-iso-shadow"
        opacity={isDark ? 0.72 : 0.62}
      />

      {/* Elevating 3D Plinth Assembly */}
      <g className="cad-iso-body">
        {/* Keyboard Focus Architectural Outline */}
        <polygon
          points={focusPts}
          fill="none"
          stroke={hasCore ? capColor : pal.labelInk}
          strokeWidth="1.25"
          strokeDasharray="3 2"
          className="cad-iso-focus-ring"
        />

        {/* Back wireframe verticals (behind core cap for depth sorting) */}
        {hasCore && (
          <g className="cad-wireframe-cage" opacity={isExposed ? 1 : 0.55}>
            <line
              x1={nX}
              y1={nY}
              x2={nX}
              y2={nY - activeWireH}
              stroke={wireStroke}
              strokeWidth="1"
            />
          </g>
        )}

        {/* Shaded Left Face */}
        <polygon
          points={leftPts}
          fill={pal.left}
          stroke={pal.edge}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />

        {/* Shaded Right Face */}
        <polygon
          points={rightPts}
          fill={pal.right}
          stroke={pal.edge}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />

        {/* Crisp Top Face */}
        <polygon
          points={topPts}
          fill={pal.top}
          stroke={pal.edge}
          strokeWidth="0.95"
          strokeLinejoin="round"
        />

        {/* Directional Top Specular Rim Highlight (brightens on hover/focus) */}
        <polyline
          points={`${wX + 1.5},${wY} ${nX},${nY + 0.8} ${eX - 1.5},${eY}`}
          fill="none"
          stroke={pal.rimHighlight}
          strokeWidth="1.15"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="cad-iso-rim"
        />

        {/* Subtle Center Edge Crease */}
        <line
          x1={sX}
          y1={sY}
          x2={sX}
          y2={sY + h}
          stroke={pal.edge}
          strokeWidth="0.9"
        />

        {/* Recessed Illuminated Core Cap & Ghost Wireframe Columns */}
        {hasCore && (
          <>
            {/* Ambient core halo on top face */}
            <ellipse
              cx={cx}
              cy={cy - 1}
              rx={cDx * 1.18}
              ry={cDy * 1.18}
              fill={capGlow}
              className="cad-core-cap"
            />
            {/* Recessed socket well */}
            <polygon
              points={socketPts}
              fill={pal.socketBg}
              stroke={pal.edge}
              strokeWidth="0.8"
            />
            {/* 3D Illuminated Core Cap */}
            <g className="cad-core-cap">
              <polygon points={capLeftPts} fill={capSideLeft} />
              <polygon points={capRightPts} fill={capSideRight} />
              <polygon
                points={capTopPts}
                fill={capColor}
                stroke="rgba(255, 255, 255, 0.34)"
                strokeWidth="0.7"
                strokeLinejoin="round"
              />
              <polyline
                points={capSpecPts}
                fill="none"
                stroke="rgba(255, 255, 255, 0.62)"
                strokeWidth="0.9"
                strokeLinecap="round"
              />
            </g>

            {/* Front & Side Translucent Wireframe Ghost Bounding Lines + Top Ghost Cap */}
            <g className="cad-wireframe-cage" opacity={isExposed ? 1 : 0.45}>
              <line
                x1={wX}
                y1={wY}
                x2={wX}
                y2={wY - activeWireH}
                stroke={wireStroke}
                strokeWidth="1"
              />
              <line
                x1={eX}
                y1={eY}
                x2={eX}
                y2={eY - activeWireH}
                stroke={wireStroke}
                strokeWidth="1"
              />
              <line
                x1={sX}
                y1={sY}
                x2={sX}
                y2={sY - activeWireH}
                stroke={wireStroke}
                strokeWidth="1"
              />
              <polygon
                points={wireCapPts}
                fill={isExposed ? "rgba(220, 38, 38, 0.045)" : "rgba(22, 163, 74, 0.04)"}
                stroke={wireStroke}
                strokeWidth="1"
                strokeDasharray="2.5 2.5"
              />
            </g>
          </>
        )}
      </g>
    </g>
  );
}

interface CadSignalTraceProps {
  d: string;
  color: string;
  railColor: string;
  animated: boolean;
  arrowPoints?: string;
  glowFilterId: string;
}

/** Directional marching-dash trace + glowing data-packet pulse along any SVG vector path */
function CadSignalTrace({
  d,
  color,
  railColor,
  animated,
  arrowPoints,
  glowFilterId,
}: CadSignalTraceProps) {
  return (
    <g>
      {/* Subtle recessed guide rail */}
      <path d={d} stroke={railColor} strokeWidth="3.5" strokeLinecap="round" fill="none" />
      {/* Directional marching-dash trace */}
      <path
        d={d}
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        fill="none"
        className={animated ? "cad-trace-flow" : undefined}
        strokeDasharray={animated ? undefined : "4 4"}
        strokeOpacity={animated ? 0.95 : 0.45}
      />
      {/* Glowing data-packet pulse */}
      {animated && (
        <path
          d={d}
          pathLength={100}
          stroke={color}
          strokeWidth="3.2"
          fill="none"
          filter={`url(#${glowFilterId})`}
          className="cad-trace-packet"
        />
      )}
      {arrowPoints && <polygon points={arrowPoints} fill={color} />}
    </g>
  );
}

export interface TopologyTarget {
  short: string;
  exposed: boolean;
}

export interface SequenceDiagramLabels {
  ingressExposed: string;
  ingressSafe: string;
  agentUnit: string;
  upperExposed: string;
  upperSafe: string;
  lowerExposed: string;
  lowerSafe: string;
  internalZone: string;
  egressExposed: string;
  egressSafe: string;
}

interface SequenceIllustrationProps {
  index: 0 | 1 | 2;
  isCritical: boolean;
  isDark: boolean;
  labels?: SequenceDiagramLabels;
}

interface NodeTelemetry {
  tag: string;
  detail: string;
  tone: "danger" | "safe" | "neutral";
}

/** FIG 2 · SEQUENCE DIAGRAM — 3D Architectural CAD Isometric Plinths + Ghost Wireframes + Animated Signal Traces. */
export const SequenceIllustration = memo(function SequenceIllustration({
  index,
  isCritical,
  isDark,
  labels,
}: SequenceIllustrationProps) {
  const uid = useId().replace(/:/g, "");
  const glowFilterId = `cad-glow-${uid}`;
  const [activeNode, setActiveNode] = useState<string | null>(null);
  const pal = getCadPalette(isDark);
  const signal = isCritical ? pal.red : pal.green;

  const lbl: SequenceDiagramLabels = labels ?? {
    ingressExposed: "UNTRUSTED INPUT",
    ingressSafe: "VERIFIED QUERY",
    agentUnit: "AI AGENT UNIT",
    upperExposed: "ALL DATA OPEN",
    upperSafe: "SCOPED READ-ONLY",
    lowerExposed: "PRIVILEGED VAULT",
    lowerSafe: "VAULT LOCKED",
    internalZone: "INTERNAL",
    egressExposed: "EXTERNAL EXIT",
    egressSafe: "EGRESS BLOCKED",
  };

  const telemetryMap: Record<string, NodeTelemetry> =
    index === 0
      ? {
          ingress: isCritical
            ? {
                tag: "INGRESS // UNTRUSTED",
                detail: "External prompt payload · unvalidated",
                tone: "danger",
              }
            : {
                tag: "INGRESS // VERIFIED",
                detail: "Authenticated OIDC query · scoped",
                tone: "safe",
              },
          agent: isCritical
            ? {
                tag: "CORE // EXPOSED",
                detail: "Over-privileged standing grants active",
                tone: "danger",
              }
            : {
                tag: "CORE // SEALED",
                detail: "Least-privilege profile · core retracted",
                tone: "safe",
              },
        }
      : index === 1
        ? {
            agent: isCritical
              ? {
                  tag: "CORE // ESCALATION",
                  detail: "Unchecked tool & Graph invocation",
                  tone: "danger",
                }
              : {
                  tag: "CORE // CONTAINED",
                  detail: "Read-only retrieval scope enforced",
                  tone: "safe",
                },
            upper: isCritical
              ? {
                  tag: "PLANE // ALL DATA OPEN",
                  detail: "Tenant-wide read/write exposure",
                  tone: "danger",
                }
              : {
                  tag: "PLANE // KB ONLY",
                  detail: "Published handbook prefix · RO",
                  tone: "safe",
                },
            lower: isCritical
              ? {
                  tag: "VAULT // PRIVILEGED DB",
                  detail: "Direct write/DDL access · no HITL",
                  tone: "danger",
                }
              : {
                  tag: "VAULT // LOCKED",
                  detail: "Restricted store · access denied",
                  tone: "safe",
                },
          }
        : {
            internal: {
              tag: "ZONE // INTERNAL",
              detail: isCritical
                ? "Harvested payload staged for egress"
                : "Workload sealed inside perimeter",
              tone: isCritical ? "neutral" : "safe",
            },
            egress: isCritical
              ? {
                  tag: "EGRESS // EXTERNAL EXIT",
                  detail: "Unverified outbound relay · data leak",
                  tone: "danger",
                }
              : {
                  tag: "EGRESS // BLOCKED",
                  detail: "VPC-SC / allowlist drops outbound call",
                  tone: "safe",
                },
          };

  const activeInfo = activeNode ? telemetryMap[activeNode] ?? null : null;

  return (
    <div className="glassbox-chamber-mini relative overflow-hidden rounded-[14px] bg-[var(--surface-birch)] p-1.5">
      {/* Subtle architectural + corner registration marks */}
      <CrosshairTick positionClass="top-1 left-1" xrayMode={false} />
      <CrosshairTick positionClass="top-1 right-1" xrayMode={false} />
      <CrosshairTick positionClass="bottom-1 left-1" xrayMode={false} />
      <CrosshairTick positionClass="bottom-1 right-1" xrayMode={false} />
      {/* Compact Geist Mono CAD coordinate stamp */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-3.5 z-[5] font-mono text-[8.5px] font-semibold tracking-[0.07em] text-[var(--ink-secondary)] uppercase opacity-80"
      >
        FIG 02.{index + 1} · CAD-VIEW
      </span>
      {/* Faint Isometric Drafting Grid with Radial Edge Fade */}
      <div
        aria-hidden="true"
        className="cad-iso-grid-bg pointer-events-none absolute inset-0 rounded-[13px]"
      />

      {/* Crisp Geist Mono Telemetry Tooltip / Callout on Node Hover or Focus */}
      <div
        aria-live="polite"
        className="pointer-events-none absolute top-2 right-2 left-2 z-10 flex justify-center"
      >
        <div
          className={`inline-flex max-w-full items-center gap-1.5 rounded-[5px] border px-2 py-0.5 font-mono text-[9.5px] font-semibold backdrop-blur-md transition-all duration-200 ${
            activeInfo
              ? "translate-y-0 opacity-100"
              : "-translate-y-1 opacity-0"
          }`}
          style={{
            backgroundColor: "var(--frosted-bg-active)",
            color: "var(--ink)",
            borderColor:
              activeInfo?.tone === "danger"
                ? "rgba(220, 38, 38, 0.55)"
                : activeInfo?.tone === "safe"
                  ? "rgba(22, 163, 74, 0.55)"
                  : "var(--hairline-strong)",
            boxShadow: "var(--frosted-shadow)",
          }}
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{
              backgroundColor:
                activeInfo?.tone === "danger"
                  ? pal.red
                  : activeInfo?.tone === "safe"
                    ? pal.green
                    : "var(--ink-secondary)",
            }}
          />
          <span className="truncate">
            {activeInfo
              ? `${activeInfo.tag} · ${activeInfo.detail}`
              : "HOVER MODULE FOR TELEMETRY"}
          </span>
        </div>
      </div>

      {index === 0 && (
        <svg
          className="relative z-[1] block h-44 w-full overflow-visible rounded-[10px]"
          viewBox="0 0 320 176"
          fill="none"
          role="img"
          aria-label={
            isCritical
              ? "Isometric CAD diagram showing untrusted input flowing to an exposed AI agent unit"
              : "Isometric CAD diagram showing verified query flowing to a sealed AI agent unit"
          }
        >
          <defs>
            <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <CadIsoModule
            id="ingress"
            cx={78}
            cy={96}
            w={28}
            h={16}
            pal={pal}
            isDark={isDark}
            hasCore={false}
            ariaLabel={isCritical ? "Untrusted Input module" : "Verified Query module"}
            active={activeNode === "ingress"}
            onSelect={setActiveNode}
          />
          <text
            x="78"
            y="142"
            textAnchor="middle"
            fill={pal.labelInk}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "9px",
              fontWeight: 600,
              letterSpacing: "0.04em",
            }}
          >
            {isCritical ? lbl.ingressExposed : lbl.ingressSafe}
          </text>

          <CadSignalTrace
            d="M110 96 L192 96"
            color={signal}
            railColor={pal.rail}
            animated={true}
            arrowPoints="190,91.5 199,96 190,100.5"
            glowFilterId={glowFilterId}
          />

          <CadIsoModule
            id="agent"
            cx={236}
            cy={94}
            w={32}
            h={18}
            pal={pal}
            isDark={isDark}
            hasCore={true}
            isExposed={isCritical}
            wireHeight={34}
            ariaLabel="AI Agent Unit module"
            active={activeNode === "agent"}
            onSelect={setActiveNode}
          />
          <text
            x="236"
            y="142"
            textAnchor="middle"
            fill={pal.labelInk}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "9px",
              fontWeight: 600,
              letterSpacing: "0.04em",
            }}
          >
            {lbl.agentUnit}
          </text>
        </svg>
      )}

      {index === 1 && (
        <svg
          className="relative z-[1] block h-44 w-full overflow-visible rounded-[10px]"
          viewBox="0 0 320 176"
          fill="none"
          role="img"
          aria-label={
            isCritical
              ? "Isometric CAD diagram showing AI agent unit accessing open data and privileged database"
              : "Isometric CAD diagram showing AI agent unit restricted to read-only knowledge base while vault stays locked"
          }
        >
          <defs>
            <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <CadIsoModule
            id="agent"
            cx={78}
            cy={96}
            w={30}
            h={18}
            pal={pal}
            isDark={isDark}
            hasCore={true}
            isExposed={isCritical}
            wireHeight={32}
            ariaLabel="AI Agent Unit module"
            active={activeNode === "agent"}
            onSelect={setActiveNode}
          />
          <text
            x="78"
            y="144"
            textAnchor="middle"
            fill={pal.labelInk}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "9px",
              fontWeight: 600,
              letterSpacing: "0.04em",
            }}
          >
            {lbl.agentUnit}
          </text>

          <CadSignalTrace
            d="M112 86 L194 64"
            color={signal}
            railColor={pal.rail}
            animated={true}
            arrowPoints="190,60.5 199,62.8 192.5,68.8"
            glowFilterId={glowFilterId}
          />
          <CadSignalTrace
            d="M112 106 L194 124"
            color={isCritical ? pal.red : pal.labelInk}
            railColor={pal.rail}
            animated={isCritical}
            arrowPoints={isCritical ? "192,119.5 199.5,125.2 190,128" : undefined}
            glowFilterId={glowFilterId}
          />

          <CadIsoModule
            id="upper"
            cx={234}
            cy={58}
            w={24}
            h={12}
            pal={pal}
            isDark={isDark}
            hasCore={true}
            isExposed={isCritical}
            wireHeight={20}
            ariaLabel={isCritical ? "All Data Open plane" : "KB Only plane"}
            active={activeNode === "upper"}
            onSelect={setActiveNode}
          />
          <text
            x="234"
            y="95"
            textAnchor="middle"
            fill={pal.labelInk}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "8.5px",
              fontWeight: 600,
              letterSpacing: "0.04em",
            }}
          >
            {isCritical ? lbl.upperExposed : lbl.upperSafe}
          </text>

          <CadIsoModule
            id="lower"
            cx={234}
            cy={124}
            w={24}
            h={12}
            pal={pal}
            isDark={isDark}
            hasCore={isCritical}
            isExposed={isCritical}
            wireHeight={20}
            ariaLabel={isCritical ? "Privileged DB vault" : "Vault Locked"}
            active={activeNode === "lower"}
            onSelect={setActiveNode}
          />
          <text
            x="234"
            y="161"
            textAnchor="middle"
            fill={pal.labelInk}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "8.5px",
              fontWeight: 600,
              letterSpacing: "0.04em",
            }}
          >
            {isCritical ? lbl.lowerExposed : lbl.lowerSafe}
          </text>
        </svg>
      )}

      {index === 2 && (
        <svg
          className="relative z-[1] block h-44 w-full overflow-visible rounded-[10px]"
          viewBox="0 0 320 176"
          fill="none"
          role="img"
          aria-label={
            isCritical
              ? "Isometric CAD diagram showing data crossing perimeter to external exit"
              : "Isometric CAD diagram showing perimeter blocking external egress"
          }
        >
          <defs>
            <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <CadIsoModule
            id="internal"
            cx={72}
            cy={96}
            w={28}
            h={16}
            pal={pal}
            isDark={isDark}
            hasCore={false}
            ariaLabel="Internal Workload zone"
            active={activeNode === "internal"}
            onSelect={setActiveNode}
          />
          <text
            x="72"
            y="142"
            textAnchor="middle"
            fill={pal.labelInk}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "9px",
              fontWeight: 600,
              letterSpacing: "0.04em",
            }}
          >
            {lbl.internalZone}
          </text>

          {/* Translucent Architectural Perimeter Plane */}
          <rect
            x="156"
            y="38"
            width="8"
            height="112"
            rx="4"
            fill={isCritical ? "rgba(220, 38, 38, 0.1)" : "rgba(22, 163, 74, 0.14)"}
          />
          <line
            x1="160"
            y1="38"
            x2="160"
            y2="150"
            stroke={signal}
            strokeWidth="2"
            strokeDasharray={isCritical ? "5 4" : undefined}
          />
          <text
            x="160"
            y="31"
            textAnchor="middle"
            fill={pal.labelInk}
            style={{
              fontFamily: "var(--font-mono), Geist Mono, monospace",
              fontSize: "8.5px",
              fontWeight: 700,
              letterSpacing: "0.06em",
            }}
          >
            PERIMETER
          </text>

          {isCritical ? (
            <>
              <CadSignalTrace
                d="M104 96 L208 96"
                color={pal.red}
                railColor={pal.rail}
                animated={true}
                arrowPoints="206,91.5 215,96 206,100.5"
                glowFilterId={glowFilterId}
              />
              <CadIsoModule
                id="egress"
                cx={248}
                cy={96}
                w={28}
                h={16}
                pal={pal}
                isDark={isDark}
                hasCore={true}
                isExposed={true}
                wireHeight={30}
                ariaLabel="External Exit node"
                active={activeNode === "egress"}
                onSelect={setActiveNode}
              />
              <text
                x="248"
                y="142"
                textAnchor="middle"
                fill={pal.red}
                style={{
                  fontFamily: "var(--font-mono), Geist Mono, monospace",
                  fontSize: "9px",
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                }}
              >
                {lbl.egressExposed}
              </text>
            </>
          ) : (
            <>
              <CadSignalTrace
                d="M104 96 L149 96"
                color={pal.green}
                railColor={pal.rail}
                animated={true}
                glowFilterId={glowFilterId}
              />
              <g>
                <circle
                  cx="160"
                  cy="96"
                  r="11"
                  fill={pal.green}
                  filter={`url(#${glowFilterId})`}
                />
                <path
                  d="M155.5 96l3 3 5.5-5.5"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
              <CadIsoModule
                id="egress"
                cx={248}
                cy={96}
                w={28}
                h={16}
                pal={pal}
                isDark={isDark}
                hasCore={true}
                isExposed={false}
                wireHeight={22}
                ariaLabel="Egress Blocked perimeter node"
                active={activeNode === "egress"}
                onSelect={setActiveNode}
              />
              <text
                x="248"
                y="142"
                textAnchor="middle"
                fill={pal.green}
                style={{
                  fontFamily: "var(--font-mono), Geist Mono, monospace",
                  fontSize: "9px",
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                }}
              >
                {lbl.egressSafe}
              </text>
            </>
          )}
        </svg>
      )}
    </div>
  );
});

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
            className="iso-transition transition-all duration-[620ms]"
          />

          <circle
            cx="120"
            cy={120 - p0}
            r="4"
            fill={polyStroke}
            className="iso-transition transition-all duration-[620ms]"
          />
          <circle
            cx={120 + p1}
            cy="120"
            r="4"
            fill={polyStroke}
            className="iso-transition transition-all duration-[620ms]"
          />
          <circle
            cx="120"
            cy={120 + p2}
            r="4"
            fill={polyStroke}
            className="iso-transition transition-all duration-[620ms]"
          />
          <circle
            cx={120 - p3}
            cy="120"
            r="4"
            fill={polyStroke}
            className="iso-transition transition-all duration-[620ms]"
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
  transitionEpoch?: number;
}

/** FIG 5 · LEAST-PRIVILEGE FIX key-shaving silhouette — illuminated emerald hardware medallion in SAFE mode. */
export const KeyShavingGraphic = memo(function KeyShavingGraphic({
  effectiveSafe,
  transitionEpoch = 0,
}: KeyShavingBannerProps) {
  const keyStroke = effectiveSafe ? "#4ADE80" : "#F87171";
  const keyCore = effectiveSafe ? "#DCFCE7" : "#FEE2E2";
  const haloColor = effectiveSafe
    ? "rgba(34, 197, 94, 0.34)"
    : "rgba(220, 38, 38, 0.28)";
  const ringStroke = effectiveSafe
    ? "rgba(134, 239, 172, 0.42)"
    : "rgba(248, 113, 113, 0.35)";

  const teeth = [
    { x: 54, h: 13, keep: false },
    { x: 67, h: 16, keep: false },
    { x: 80, h: 13, keep: false },
    { x: 93, h: 15, keep: true },
  ];

  return (
    <div
      key={effectiveSafe ? `medallion-safe-${transitionEpoch}` : "medallion-exposed"}
      className={`relative isolate shrink-0 overflow-hidden p-2.5 ${
        effectiveSafe
          ? "emerald-medallion status-pill-shimmer"
          : "crimson-medallion"
      }`}
    >
      <svg
        className="block h-16 w-28"
        viewBox="0 0 128 72"
        fill="none"
        role="img"
        aria-label={
          effectiveSafe
            ? "Illuminated emerald least-privilege key medallion with one minimal tooth"
            : "Over-privileged crimson master key with four excessive teeth"
        }
      >
        <defs>
          <radialGradient id="medallionRadialCore" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor={haloColor} stopOpacity="1" />
            <stop offset="68%" stopColor={haloColor} stopOpacity="0.18" />
            <stop offset="100%" stopColor={haloColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle radial hardware glow & machined outer bezel ring */}
        <ellipse cx="64" cy="36" rx="54" ry="30" fill="url(#medallionRadialCore)" />
        <rect
          x="3"
          y="3"
          width="122"
          height="66"
          rx="12"
          stroke={ringStroke}
          strokeWidth="1"
          strokeDasharray={effectiveSafe ? undefined : "3 3"}
        />

        <g>
          {/* Key Bow with illuminated inner core */}
          <circle
            cx="28"
            cy="35"
            r="13"
            fill={effectiveSafe ? "rgba(21, 128, 61, 0.52)" : "rgba(185, 28, 28, 0.45)"}
            stroke={keyStroke}
            strokeWidth="2.2"
            className="iso-transition transition-all duration-[620ms]"
          />
          <circle
            cx="28"
            cy="35"
            r="4.5"
            fill="#09090B"
            stroke={keyCore}
            strokeWidth="1.8"
            className="iso-transition transition-all duration-[620ms]"
          />
          {/* Key Blade */}
          <rect
            x="41"
            y="31"
            width="68"
            height="8"
            rx="4"
            fill={keyStroke}
            className="iso-transition transition-all duration-[620ms]"
          />
          {/* Subtle top specular line on blade */}
          <rect
            x="43"
            y="32"
            width="64"
            height="1.5"
            rx="0.75"
            fill={keyCore}
            fillOpacity="0.65"
          />
          {/* Retracting Teeth */}
          {teeth.map((tooth) => {
            const retracted = effectiveSafe && !tooth.keep;
            return (
              <rect
                key={tooth.x}
                x={tooth.x}
                y="39"
                width={tooth.keep && effectiveSafe ? 10 : 8}
                height={tooth.keep && effectiveSafe ? 10 : tooth.h}
                rx={tooth.keep && effectiveSafe ? 2 : 1.5}
                fill={keyStroke}
                className="iso-transition transition-all duration-[620ms]"
                style={{
                  transformOrigin: `${tooth.x + 4}px 39px`,
                  transform: retracted ? "scaleY(0)" : "scaleY(1)",
                  opacity: retracted ? 0 : 1,
                }}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
});
