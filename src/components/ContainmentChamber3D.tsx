"use client";

import { memo, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  LOCKDOWN_CHOREOGRAPHY_MS,
  easeMechanicalSpring,
  resolveChoreographyStartTime,
} from "@/lib/motion";
import {
  createVisibilityAwareLoop,
  disposeThreeResources,
} from "@/lib/webgl-utils";
import {
  GlassboxViewportOverlay,
  StageOrbitXRayControls,
  XRayTelemetryChip,
} from "./AssemblyFigures";

interface ContainmentChamber3DProps {
  isExposed: boolean; // true = open red/amber vault; false = interlocked green vault
  lens: "plain" | "engineer";
  /** Shared monotonic transition epoch synchronizing lockdown choreography across FIG 1/2/3 */
  transitionEpoch?: number;
  /** Optional faster snap duration (e.g., 350ms when triggered by Emergency Kill Switch) */
  snapDurationMs?: number;
  /** True when Emergency Kill Switch severed active sessions */
  killSwitchActive?: boolean;
  /** Internal token TTL string revealed in CAD X-RAY mode */
  ttlTelemetry?: string;
  /** Internal privilege path summary revealed in CAD X-RAY mode */
  privilegePathTelemetry?: string;
  isDark: boolean;
}

interface SegmentRef {
  group: THREE.Group;
  ring: "inner" | "outer";
  baseAngle: number;
}

interface ChamberHandles {
  floorGridMat: THREE.LineBasicMaterial;
  plinthMat: THREE.MeshStandardMaterial;
  plinthEdgeMat: THREE.LineBasicMaterial;
  draftMat: THREE.LineBasicMaterial;
  coreMat: THREE.MeshStandardMaterial;
  coreEdgeMat: THREE.LineBasicMaterial;
  gimbalMat: THREE.MeshBasicMaterial;
  sealHaloMesh: THREE.Mesh;
  sealHaloMat: THREE.MeshBasicMaterial;
  innerBodyMat: THREE.MeshStandardMaterial;
  innerEdgeMat: THREE.LineBasicMaterial;
  outerBodyMat: THREE.MeshStandardMaterial;
  outerEdgeMat: THREE.LineBasicMaterial;
  segments: SegmentRef[];
  extMat: THREE.MeshStandardMaterial;
  extCapMat: THREE.MeshStandardMaterial;
  extEdgeMat: THREE.LineBasicMaterial;
  extAnchorMat: THREE.LineBasicMaterial;
  beamMat: THREE.LineBasicMaterial;
  pulseMeshes: THREE.Mesh[];
  pulseMat: THREE.MeshBasicMaterial;
  openFactor: number;
  fromOpen: number;
  toOpen: number;
  choreoStart: number;
  choreoDuration: number;
  baseSealOpacity: number;
  targetExposed: boolean;
  isDark: boolean;
  xrayGroup: THREE.Group;
  xraySpindleMat: THREE.LineBasicMaterial;
  xrayBusMat: THREE.LineBasicMaterial;
}

/** Create a thick solid 3D curved shield arc segment via ExtrudeGeometry. */
function createArcSegmentGeometry(
  innerR: number,
  outerR: number,
  arcLen: number,
  height: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const half = arcLen / 2;
  shape.absarc(0, 0, outerR, -half, half, false);
  shape.absarc(0, 0, innerR, half, -half, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 16,
  });
  // Rotate so the extrusion rises vertically along +Y, centered on Y = 0
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -height / 2, 0);
  return geo;
}

const DEFAULT_THETA = 0.36;
const DEFAULT_PHI = 0.92;
const PLINTH_TOP_Y = 0.12;
const FLOOR_Y = -0.13;
const EXT_NODES: [number, number, number][] = [
  [-2.45, 0.56, 0.0],
  [2.45, 0.56, 0.0],
];

function syncChamberVisuals(
  h: ChamberHandles,
  isExposed: boolean,
  isDark: boolean,
  xrayMode: boolean,
  snap = false,
  transitionEpoch?: number,
  snapDurationMs?: number
) {
  const redHex = isDark ? 0xff453a : 0xd93829;
  const amberHex = isDark ? 0xff9f0a : 0xc97a16;
  const greenHex = isDark ? 0x32d74b : 0x247a4b;
  const ceramicHex = isDark ? 0x222227 : 0xffffff;
  const plinthHex = isDark ? 0x18181d : 0xf4f1eb;
  const edgeHex = isDark ? 0xe5e5ea : 0x18181b;
  const xrayEdgeHex = isDark ? 0x38bdf8 : 0x0284c7;
  const draftHex = isDark ? 0x3a3a44 : 0x9b998f;

  const duration = snapDurationMs ?? LOCKDOWN_CHOREOGRAPHY_MS;
  const nextGoal = isExposed ? 1 : 0;
  if (snap) {
    h.openFactor = nextGoal;
    h.fromOpen = nextGoal;
    h.toOpen = nextGoal;
    h.choreoStart = performance.now() - duration;
    h.choreoDuration = duration;
  } else if (Math.abs(h.toOpen - nextGoal) > 0.001) {
    h.fromOpen = h.openFactor;
    h.toOpen = nextGoal;
    h.choreoStart = resolveChoreographyStartTime(transitionEpoch);
    h.choreoDuration = duration;
  }

  h.targetExposed = isExposed;
  h.isDark = isDark;

  const shellOpacity = isDark ? 0.14 : 0.12;
  h.xrayGroup.visible = xrayMode;
  h.xraySpindleMat.color.setHex(isExposed ? redHex : greenHex);
  h.xrayBusMat.color.setHex(xrayEdgeHex);

  h.floorGridMat.color.setHex(xrayMode ? xrayEdgeHex : draftHex);
  h.floorGridMat.opacity = xrayMode ? (isDark ? 0.34 : 0.28) : isDark ? 0.24 : 0.2;

  h.plinthMat.color.setHex(xrayMode ? xrayEdgeHex : plinthHex);
  h.plinthMat.metalness = isDark ? 0.48 : 0.08;
  h.plinthMat.roughness = isDark ? 0.34 : 0.55;
  h.plinthMat.transparent = true;
  h.plinthMat.opacity = xrayMode ? shellOpacity : 1;
  h.plinthMat.depthWrite = !xrayMode;
  h.plinthEdgeMat.color.setHex(xrayMode ? xrayEdgeHex : edgeHex);
  h.plinthEdgeMat.opacity = xrayMode ? 0.92 : isDark ? 0.44 : 0.36;
  h.draftMat.color.setHex(xrayMode ? xrayEdgeHex : draftHex);
  h.draftMat.opacity = xrayMode ? 0.72 : isDark ? 0.44 : 0.4;

  const coreAccent = isExposed ? redHex : greenHex;
  h.coreMat.color.setHex(coreAccent);
  h.coreMat.emissive.setHex(coreAccent);
  h.coreMat.emissiveIntensity = isDark ? 0.46 : 0.16;
  h.coreMat.transparent = true;
  h.coreMat.opacity = xrayMode ? 0.28 : 1;
  h.coreMat.depthWrite = !xrayMode;
  h.coreEdgeMat.color.setHex(xrayMode ? coreAccent : isDark ? coreAccent : edgeHex);
  h.gimbalMat.color.setHex(coreAccent);
  h.gimbalMat.opacity = isExposed ? 0.55 : 0.85;
  h.sealHaloMat.color.setHex(coreAccent);
  h.baseSealOpacity = isExposed ? 0.35 : 0.85;
  h.sealHaloMat.opacity = h.baseSealOpacity;

  // Update shared inner & outer shield materials once (shared across all 8 arc segments)
  const innerSegColor = isExposed ? amberHex : greenHex;
  const outerSegColor = isExposed ? redHex : greenHex;
  const shieldEmissiveIntensity = isExposed
    ? isDark
      ? 0.16
      : 0.04
    : isDark
      ? 0.24
      : 0.08;

  h.innerBodyMat.color.setHex(
    xrayMode ? innerSegColor : isExposed ? ceramicHex : greenHex
  );
  h.innerBodyMat.metalness = isDark ? 0.45 : 0.08;
  h.innerBodyMat.roughness = isDark ? 0.32 : 0.44;
  h.innerBodyMat.emissive.setHex(innerSegColor);
  h.innerBodyMat.emissiveIntensity = shieldEmissiveIntensity;
  h.innerBodyMat.transparent = true;
  h.innerBodyMat.opacity = xrayMode ? shellOpacity : 1;
  h.innerBodyMat.depthWrite = !xrayMode;
  h.innerEdgeMat.color.setHex(innerSegColor);

  h.outerBodyMat.color.setHex(
    xrayMode ? outerSegColor : isExposed ? ceramicHex : greenHex
  );
  h.outerBodyMat.metalness = isDark ? 0.45 : 0.08;
  h.outerBodyMat.roughness = isDark ? 0.32 : 0.44;
  h.outerBodyMat.emissive.setHex(outerSegColor);
  h.outerBodyMat.emissiveIntensity = shieldEmissiveIntensity;
  h.outerBodyMat.transparent = true;
  h.outerBodyMat.opacity = xrayMode ? shellOpacity : 1;
  h.outerBodyMat.depthWrite = !xrayMode;
  h.outerEdgeMat.color.setHex(outerSegColor);

  // Update shared external satellite materials once (shared across both external risk nodes)
  const nodeColor = isExposed ? redHex : greenHex;
  h.extMat.color.setHex(xrayMode ? xrayEdgeHex : ceramicHex);
  h.extMat.metalness = isDark ? 0.36 : 0.06;
  h.extMat.roughness = isDark ? 0.38 : 0.42;
  h.extMat.transparent = true;
  h.extMat.opacity = xrayMode ? shellOpacity : 1;
  h.extMat.depthWrite = !xrayMode;
  h.extCapMat.color.setHex(nodeColor);
  h.extCapMat.emissive.setHex(nodeColor);
  h.extCapMat.emissiveIntensity = isExposed
    ? isDark
      ? 0.45
      : 0.18
    : isDark
      ? 0.28
      : 0.1;
  h.extCapMat.transparent = xrayMode;
  h.extCapMat.opacity = xrayMode ? 0.4 : 1;
  h.extEdgeMat.color.setHex(
    xrayMode ? xrayEdgeHex : isExposed ? redHex : edgeHex
  );
  h.extEdgeMat.opacity = xrayMode ? 0.96 : isExposed ? 0.95 : 0.65;
  h.extAnchorMat.color.setHex(xrayMode ? xrayEdgeHex : edgeHex);
  h.extAnchorMat.opacity = xrayMode ? 0.68 : isDark ? 0.3 : 0.24;
  h.beamMat.color.setHex(
    isExposed ? redHex : xrayMode ? xrayEdgeHex : draftHex
  );
  h.beamMat.opacity = isExposed ? 0.88 : xrayMode ? 0.56 : 0.24;

  h.pulseMat.color.setHex(redHex);
  h.pulseMeshes.forEach((mesh) => {
    mesh.visible = isExposed;
  });
}

/**
 * Interactive Three.js 3D Dual-State Containment Chamber (FIG 3).
 * Outer concentric shield segments retract & rotate open when exposed,
 * then lock closed into a Signal Green vault along the exact mechanical spring curve
 * (cubic-bezier(0.22, 1, 0.36, 1)) synchronized with FIG 1 & FIG 2.
 */
export const ContainmentChamber3D = memo(function ContainmentChamber3D({
  isExposed,
  lens,
  transitionEpoch,
  snapDurationMs,
  killSwitchActive = false,
  ttlTelemetry,
  privilegePathTelemetry,
  isDark,
}: ContainmentChamber3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelCoreRef = useRef<HTMLDivElement | null>(null);
  const labelShieldRef = useRef<HTMLDivElement | null>(null);
  const labelExtRef = useRef<HTMLDivElement | null>(null);
  const leaderRefs = useRef<(SVGLineElement | null)[]>([]);
  const anchorDotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const handlesRef = useRef<ChamberHandles | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [xrayMode, setXrayMode] = useState(false);

  const orbitRef = useRef({
    theta: DEFAULT_THETA,
    phi: DEFAULT_PHI,
    radius: 7.4,
    targetTheta: DEFAULT_THETA,
    targetPhi: DEFAULT_PHI,
    dragging: false,
    lastX: 0,
    lastY: 0,
    idleTimer: 0,
  });

  const latestPropsRef = useRef({ isExposed, transitionEpoch, isDark, xrayMode });
  useEffect(() => {
    latestPropsRef.current = { isExposed, transitionEpoch, isDark, xrayMode };
  }, [isExposed, transitionEpoch, isDark, xrayMode]);

  // Apply live theme, X-RAY wireframe, and synchronized dual-state transitions cleanly without recreating WebGL
  useEffect(() => {
    const h = handlesRef.current;
    if (!h) return;
    syncChamberVisuals(
      h,
      isExposed,
      isDark,
      xrayMode,
      false,
      transitionEpoch,
      snapDurationMs
    );
  }, [isExposed, transitionEpoch, snapDurationMs, isDark, xrayMode]);

  // Initialize WebGL scene once on mount
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = motionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduceMotion = e.matches;
    };
    motionQuery.addEventListener("change", onMotionChange);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      motionQuery.removeEventListener("change", onMotionChange);
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1.6, 0.1, 100);

    // Cohesive Nordic architectural studio lighting matching FIG 1 & SafetyDimensions3D
    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d3c8, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(5, 9, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const disposables: { dispose: () => void }[] = [];

    // Subtle surrounding architectural floor drafting grid (matches FIG 1 stage)
    const floorVerts: number[] = [];
    const floorExtent = 4.0;
    const floorStep = 0.8;
    for (let i = -floorExtent; i <= floorExtent + 0.01; i += floorStep) {
      floorVerts.push(i, FLOOR_Y, -floorExtent, i, FLOOR_Y, floorExtent);
      floorVerts.push(-floorExtent, FLOOR_Y, i, floorExtent, FLOOR_Y, i);
    }
    const floorGridGeo = new THREE.BufferGeometry();
    floorGridGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(floorVerts, 3)
    );
    const floorGridMat = new THREE.LineBasicMaterial({
      color: 0x9b998f,
      transparent: true,
      opacity: 0.2,
    });
    scene.add(new THREE.LineSegments(floorGridGeo, floorGridMat));
    disposables.push(floorGridGeo, floorGridMat);

    // Precision Circular Drafting Plinth
    const plinthGeo = new THREE.CylinderGeometry(2.05, 2.18, 0.22, 48);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xf4f1eb,
      roughness: 0.55,
      metalness: 0.08,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = 0;
    scene.add(plinthMesh);

    const plinthEdgeGeo = new THREE.EdgesGeometry(plinthGeo, 25);
    const plinthEdgeMat = new THREE.LineBasicMaterial({
      color: 0x18181b,
      transparent: true,
      opacity: 0.36,
    });
    plinthMesh.add(new THREE.LineSegments(plinthEdgeGeo, plinthEdgeMat));
    disposables.push(plinthGeo, plinthMat, plinthEdgeGeo, plinthEdgeMat);

    // Concentric drafting rings engraved on plinth surface
    const draftVerts: number[] = [];
    [0.85, 1.32, 1.78].forEach((r) => {
      const segs = 48;
      for (let i = 0; i < segs; i++) {
        const a1 = (i / segs) * Math.PI * 2;
        const a2 = ((i + 1) / segs) * Math.PI * 2;
        draftVerts.push(
          Math.cos(a1) * r,
          PLINTH_TOP_Y + 0.004,
          Math.sin(a1) * r,
          Math.cos(a2) * r,
          PLINTH_TOP_Y + 0.004,
          Math.sin(a2) * r
        );
      }
    });
    const draftGeo = new THREE.BufferGeometry();
    draftGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(draftVerts, 3)
    );
    const draftMat = new THREE.LineBasicMaterial({
      color: 0x9b998f,
      transparent: true,
      opacity: 0.4,
    });
    scene.add(new THREE.LineSegments(draftGeo, draftMat));
    disposables.push(draftGeo, draftMat);

    // Central Floating Agent Core + Precision Gimbal Ring
    const coreGroup = new THREE.Group();
    const coreGeo = new THREE.IcosahedronGeometry(0.45, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xd93829,
      emissive: 0xd93829,
      emissiveIntensity: 0.16,
      roughness: 0.25,
      metalness: 0.3,
    });
    coreGroup.add(new THREE.Mesh(coreGeo, coreMat));

    const coreEdgeGeo = new THREE.EdgesGeometry(coreGeo);
    const coreEdgeMat = new THREE.LineBasicMaterial({
      color: 0x18181b,
      transparent: true,
      opacity: 0.78,
    });
    coreGroup.add(new THREE.LineSegments(coreEdgeGeo, coreEdgeMat));

    const gimbalGeo = new THREE.TorusGeometry(0.68, 0.018, 10, 48);
    const gimbalMat = new THREE.MeshBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.55,
    });
    const gimbalMesh = new THREE.Mesh(gimbalGeo, gimbalMat);
    gimbalMesh.rotation.x = Math.PI / 2.6;
    coreGroup.add(gimbalMesh);

    coreGroup.position.set(0, PLINTH_TOP_Y + 0.62, 0);
    scene.add(coreGroup);
    disposables.push(
      coreGeo,
      coreMat,
      coreEdgeGeo,
      coreEdgeMat,
      gimbalGeo,
      gimbalMat
    );

    // Upper Perimeter Seal Halo (contracts & turns Signal Green when interlocked)
    const sealHaloGeo = new THREE.TorusGeometry(1.26, 0.02, 12, 72);
    const sealHaloMat = new THREE.MeshBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.4,
    });
    const sealHaloMesh = new THREE.Mesh(sealHaloGeo, sealHaloMat);
    sealHaloMesh.rotation.x = Math.PI / 2;
    sealHaloMesh.position.y = PLINTH_TOP_Y + 0.94;
    scene.add(sealHaloMesh);
    disposables.push(sealHaloGeo, sealHaloMat);

    // Two Concentric Segmented Shield Rings (shared materials across 4 inner + 4 outer arc segments)
    const innerGeo = createArcSegmentGeometry(0.95, 1.12, Math.PI * 0.39, 0.52);
    const innerEdgeGeo = new THREE.EdgesGeometry(innerGeo, 28);
    const outerGeo = createArcSegmentGeometry(1.16, 1.34, Math.PI * 0.44, 0.74);
    const outerEdgeGeo = new THREE.EdgesGeometry(outerGeo, 28);
    const innerBodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.44,
      metalness: 0.08,
    });
    const innerEdgeMat = new THREE.LineBasicMaterial({ color: 0xc97a16 });
    const outerBodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.44,
      metalness: 0.08,
    });
    const outerEdgeMat = new THREE.LineBasicMaterial({ color: 0xd93829 });
    disposables.push(
      innerGeo,
      innerEdgeGeo,
      outerGeo,
      outerEdgeGeo,
      innerBodyMat,
      innerEdgeMat,
      outerBodyMat,
      outerEdgeMat
    );

    const innerRingGroup = new THREE.Group();
    const outerRingGroup = new THREE.Group();
    innerRingGroup.position.y = PLINTH_TOP_Y + 0.32;
    outerRingGroup.position.y = PLINTH_TOP_Y + 0.42;
    scene.add(innerRingGroup);
    scene.add(outerRingGroup);

    const segments: SegmentRef[] = [];
    for (let i = 0; i < 4; i++) {
      const baseAngle = (i * Math.PI) / 2;

      // Inner shield plate
      const ig = new THREE.Group();
      ig.add(new THREE.Mesh(innerGeo, innerBodyMat));
      ig.add(new THREE.LineSegments(innerEdgeGeo, innerEdgeMat));
      ig.rotation.y = baseAngle;
      innerRingGroup.add(ig);
      segments.push({
        group: ig,
        ring: "inner",
        baseAngle,
      });

      // Outer shield plate (offset 45° when locked down to interlock tightly)
      const og = new THREE.Group();
      og.add(new THREE.Mesh(outerGeo, outerBodyMat));
      og.add(new THREE.LineSegments(outerEdgeGeo, outerEdgeMat));
      og.rotation.y = baseAngle + Math.PI / 4;
      outerRingGroup.add(og);
      segments.push({
        group: og,
        ring: "outer",
        baseAngle: baseAngle + Math.PI / 4,
      });
    }

    // 2 Grounded External Satellite Risk Nodes (shared geometries & materials)
    const extGeo = new THREE.BoxGeometry(0.56, 0.42, 0.56);
    const extEdgeGeo = new THREE.EdgesGeometry(extGeo);
    const extCapGeo = new THREE.BoxGeometry(0.38, 0.055, 0.38);
    const pulseGeo = new THREE.SphereGeometry(0.08, 12, 12);
    const extMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.06,
    });
    const extEdgeMat = new THREE.LineBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.9,
    });
    const extCapMat = new THREE.MeshStandardMaterial({
      color: 0xd93829,
      emissive: 0xd93829,
      emissiveIntensity: 0.18,
      roughness: 0.28,
    });
    const extAnchorMat = new THREE.LineBasicMaterial({
      color: 0x18181b,
      transparent: true,
      opacity: 0.24,
    });
    const beamMat = new THREE.LineBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.85,
    });
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xd93829 });
    const pulseMeshes: THREE.Mesh[] = [];
    const extGroups: THREE.Group[] = [];
    disposables.push(
      extGeo,
      extEdgeGeo,
      extCapGeo,
      pulseGeo,
      extMat,
      extEdgeMat,
      extCapMat,
      extAnchorMat,
      beamMat,
      pulseMat
    );

    EXT_NODES.forEach(([x, y, z]) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(extGeo, extMat));
      g.add(new THREE.LineSegments(extEdgeGeo, extEdgeMat));

      const cMesh = new THREE.Mesh(extCapGeo, extCapMat);
      cMesh.position.y = 0.24;
      g.add(cMesh);

      // Architectural floor anchor post matching FIG 1
      const aGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -0.21, 0),
        new THREE.Vector3(0, FLOOR_Y - y, 0),
      ]);
      g.add(new THREE.Line(aGeo, extAnchorMat));

      g.position.set(x, y, z);
      scene.add(g);
      extGroups.push(g);
      disposables.push(aGeo);

      const bGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, y, 0),
        new THREE.Vector3(x, y, z),
      ]);
      scene.add(new THREE.Line(bGeo, beamMat));
      disposables.push(bGeo);

      const pMesh = new THREE.Mesh(pulseGeo, pulseMat);
      scene.add(pMesh);
      pulseMeshes.push(pMesh);
    });

    // X-RAY CAD Internal Token TTL Spindle & Radial Privilege Bus inside translucent chamber
    const xrayGroup = new THREE.Group();
    xrayGroup.visible = false;

    const xraySpindleVerts: number[] = [
      // Axial token TTL spindle through circular plinth and core
      0, FLOOR_Y, 0, 0, PLINTH_TOP_Y + 1.28, 0,
      // Internal radial crossbars inside circular plinth
      -1.95, 0, 0, 1.95, 0, 0,
      0, 0, -1.95, 0, 0, 1.95,
    ];
    const xraySpindleGeo = new THREE.BufferGeometry();
    xraySpindleGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(xraySpindleVerts, 3)
    );
    const xraySpindleMat = new THREE.LineBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.85,
    });
    xrayGroup.add(new THREE.LineSegments(xraySpindleGeo, xraySpindleMat));

    const xrayBusVerts: number[] = [];
    // Internal concentric TTL rings inside plinth substrate
    [0.52, 1.05, 1.56].forEach((r) => {
      const segs = 36;
      for (let i = 0; i < segs; i++) {
        const a1 = (i / segs) * Math.PI * 2;
        const a2 = ((i + 1) / segs) * Math.PI * 2;
        xrayBusVerts.push(
          Math.cos(a1) * r,
          0,
          Math.sin(a1) * r,
          Math.cos(a2) * r,
          0,
          Math.sin(a2) * r
        );
      }
    });
    // Internal privilege bus paths connecting plinth core directly to external endpoints
    EXT_NODES.forEach(([x, y, z]) => {
      xrayBusVerts.push(0, 0, 0, x, 0, z);
      xrayBusVerts.push(x, FLOOR_Y, z, x, y + 0.28, z);
    });
    const xrayBusGeo = new THREE.BufferGeometry();
    xrayBusGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(xrayBusVerts, 3)
    );
    const xrayBusMat = new THREE.LineBasicMaterial({
      color: 0x0369a1,
      transparent: true,
      opacity: 0.78,
    });
    xrayGroup.add(new THREE.LineSegments(xrayBusGeo, xrayBusMat));
    scene.add(xrayGroup);
    disposables.push(xraySpindleGeo, xraySpindleMat, xrayBusGeo, xrayBusMat);

    const initOpen = latestPropsRef.current.isExposed ? 1 : 0;
    const handles: ChamberHandles = {
      floorGridMat,
      plinthMat,
      plinthEdgeMat,
      draftMat,
      coreMat,
      coreEdgeMat,
      gimbalMat,
      sealHaloMesh,
      sealHaloMat,
      innerBodyMat,
      innerEdgeMat,
      outerBodyMat,
      outerEdgeMat,
      segments,
      extMat,
      extCapMat,
      extEdgeMat,
      extAnchorMat,
      beamMat,
      pulseMeshes,
      pulseMat,
      openFactor: initOpen,
      fromOpen: initOpen,
      toOpen: initOpen,
      choreoStart: performance.now() - LOCKDOWN_CHOREOGRAPHY_MS,
      choreoDuration: LOCKDOWN_CHOREOGRAPHY_MS,
      baseSealOpacity: latestPropsRef.current.isExposed ? 0.35 : 0.85,
      targetExposed: latestPropsRef.current.isExposed,
      isDark: latestPropsRef.current.isDark,
      xrayGroup,
      xraySpindleMat,
      xrayBusMat,
    };
    handlesRef.current = handles;

    // Hydrate initial state via shared helper
    syncChamberVisuals(
      handles,
      latestPropsRef.current.isExposed,
      latestPropsRef.current.isDark,
      latestPropsRef.current.xrayMode,
      true
    );

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost, false);

    let width = Math.max(container.clientWidth, 240);
    let height = Math.max(container.clientHeight, 240);
    const applySize = () => {
      width = Math.max(container.clientWidth, 1);
      height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      orbitRef.current.radius = width < 360 ? 9.8 : width < 440 ? 8.8 : 7.3;
    };
    applySize();

    // Pre-allocated projection scratch structures (zero per-frame allocations)
    const projVec = new THREE.Vector3();
    const scratchItems = [
      { idx: 0, el: null as HTMLDivElement | null, halfW: 58, ax: 0, ay: 0, x: 0, y: 0, z: 0 },
      { idx: 1, el: null as HTMLDivElement | null, halfW: 58, ax: 0, ay: 0, x: 0, y: 0, z: 0 },
      { idx: 2, el: null as HTMLDivElement | null, halfW: 58, ax: 0, ay: 0, x: 0, y: 0, z: 0 },
    ];
    let elapsed = 0;

    const renderFrame = (now: number, dt: number) => {
      const orb = orbitRef.current;

      if (!reduceMotion) {
        elapsed += dt;
        if (!orb.dragging) {
          orb.idleTimer += dt;
          if (orb.idleTimer > 2.2) {
            orb.targetTheta += dt * 0.08;
          }
        }
      }

      orb.theta += (orb.targetTheta - orb.theta) * 0.1;
      orb.phi += (orb.targetPhi - orb.phi) * 0.1;

      camera.position.set(
        orb.radius * Math.sin(orb.phi) * Math.sin(orb.theta),
        orb.radius * Math.cos(orb.phi),
        orb.radius * Math.sin(orb.phi) * Math.cos(orb.theta)
      );
      camera.lookAt(0, 0.56, 0);

      // Synchronized mechanical spring curve (cubic-bezier(0.22, 1, 0.36, 1))
      // locking inner & outer containment shields closed in lockstep with FIG 1 & FIG 2
      const h = handlesRef.current;
      let openFactor = h ? h.toOpen : 0;
      if (h) {
        const rawT = reduceMotion
          ? 1
          : Math.min(1, Math.max(0, (now - h.choreoStart) / h.choreoDuration));
        const easedT = reduceMotion ? 1 : easeMechanicalSpring(rawT);
        openFactor = h.fromOpen + (h.toOpen - h.fromOpen) * easedT;
        h.openFactor = openFactor;

        // Subtle seal-halo punctuation as shields lock tight
        const lockPulse =
          !h.targetExposed && !reduceMotion && rawT > 0 && rawT < 1
            ? Math.sin(rawT * Math.PI) * 0.15
            : 0;
        h.sealHaloMat.opacity = Math.min(1, h.baseSealOpacity + lockPulse);
      }

      // Retract shield segments radially outward when exposed; interlock tightly when locked down
      segments.forEach((seg) => {
        const radialOffset =
          seg.ring === "outer" ? openFactor * 0.42 : openFactor * 0.14;
        const rotAngle = seg.baseAngle;
        seg.group.position.set(
          Math.cos(rotAngle) * radialOffset,
          seg.ring === "outer" ? openFactor * 0.12 : 0,
          -Math.sin(rotAngle) * radialOffset
        );
      });

      innerRingGroup.rotation.y = openFactor * 0.18;
      outerRingGroup.rotation.y = openFactor * (Math.PI / 4);
      const sealScale = 1 + openFactor * 0.24;
      sealHaloMesh.scale.set(sealScale, sealScale, 1);
      sealHaloMesh.position.y = PLINTH_TOP_Y + 0.9 + openFactor * 0.14;

      coreGroup.position.y = reduceMotion
        ? PLINTH_TOP_Y + 0.62
        : PLINTH_TOP_Y + 0.62 + Math.sin(elapsed * 1.6) * 0.035;
      coreGroup.rotation.y = reduceMotion ? openFactor * 0.25 : elapsed * 0.26;
      gimbalMesh.rotation.z = openFactor * 0.3;

      // External node poise & animated egress pulses along exposed beams
      EXT_NODES.forEach(([x, y, z], idx) => {
        extGroups[idx].position.y = reduceMotion
          ? y
          : y + Math.sin(elapsed * 1.8 + idx * 1.4) * 0.03;
        const pMesh = pulseMeshes[idx];
        if (pMesh.visible) {
          const t = reduceMotion ? 0.55 : (elapsed * 0.55 + idx * 0.5) % 1;
          pMesh.position.set(x * t, y + Math.sin(t * Math.PI) * 0.1, z * t);
        }
      });

      renderer.render(scene, camera);

      // Project 3 depth-sorted HTML pills (Core, Shield Ring, External Node) & SVG CAD leader lines
      const projectEntry = (
        slotIdx: number,
        el: HTMLDivElement | null,
        ax3: number,
        ay3: number,
        az3: number,
        px3: number,
        py3: number,
        pz3: number
      ) => {
        const slot = scratchItems[slotIdx];
        slot.idx = slotIdx;
        slot.el = el;

        projVec.set(ax3, ay3, az3).project(camera);
        slot.ax = (projVec.x * 0.5 + 0.5) * width;
        slot.ay = (-projVec.y * 0.5 + 0.5) * height;

        projVec.set(px3, py3, pz3).project(camera);
        const measuredW = el
          ? Math.max(el.offsetWidth, Math.ceil(el.getBoundingClientRect().width))
          : 0;
        const halfW = measuredW > 0 ? measuredW / 2 + 10 : 58;
        const clampedHalf = Math.min(halfW, width / 2 - 4);
        slot.halfW = clampedHalf;
        slot.x = Math.max(
          clampedHalf,
          Math.min(width - clampedHalf, (projVec.x * 0.5 + 0.5) * width)
        );
        const minTopY = slot.x + clampedHalf > width - 196 ? 64 : 44;
        slot.y = Math.max(
          minTopY,
          Math.min(height - 30, (-projVec.y * 0.5 + 0.5) * height)
        );
        slot.z = projVec.z;
      };

      projectEntry(
        0,
        labelCoreRef.current,
        0,
        coreGroup.position.y + 0.36,
        0,
        0,
        coreGroup.position.y + 0.88,
        0
      );
      projectEntry(
        1,
        labelShieldRef.current,
        -0.3,
        PLINTH_TOP_Y + 0.08,
        1.32 + openFactor * 0.32,
        -0.3,
        PLINTH_TOP_Y + 0.28,
        1.55 + openFactor * 0.35
      );
      projectEntry(
        2,
        labelExtRef.current,
        EXT_NODES[1][0],
        EXT_NODES[1][1] + 0.16,
        EXT_NODES[1][2],
        EXT_NODES[1][0],
        EXT_NODES[1][1] + 0.5,
        EXT_NODES[1][2]
      );

      // Vertical separation pass so pills never overlap at any viewport width
      scratchItems.sort((a, b) => a.y - b.y);
      const minDy = 30;
      for (let i = 0; i < scratchItems.length; i++) {
        for (let j = i + 1; j < scratchItems.length; j++) {
          const a = scratchItems[i];
          const b = scratchItems[j];
          const minDx = a.halfW + b.halfW - 4;
          if (Math.abs(a.x - b.x) < minDx && b.y - a.y < minDy) {
            const shift = (minDy - (b.y - a.y)) / 2;
            const aMinTop = a.x + a.halfW > width - 196 ? 64 : 42;
            a.y = Math.max(aMinTop, a.y - shift);
            b.y = Math.min(height - 28, Math.max(a.y + minDy, b.y + shift));
          }
        }
      }

      for (let i = 0; i < scratchItems.length; i++) {
        const it = scratchItems[i];
        if (!it.el) continue;
        it.el.style.transform = `translate(-50%, -100%) translate3d(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px, 0)`;
        it.el.style.zIndex = String(Math.round((1 - it.z) * 100));

        const lineEl = leaderRefs.current[it.idx];
        if (lineEl) {
          lineEl.setAttribute("x1", it.ax.toFixed(1));
          lineEl.setAttribute("y1", it.ay.toFixed(1));
          lineEl.setAttribute("x2", it.x.toFixed(1));
          lineEl.setAttribute("y2", it.y.toFixed(1));
        }
        const dotEl = anchorDotRefs.current[it.idx];
        if (dotEl) {
          dotEl.setAttribute("cx", it.ax.toFixed(1));
          dotEl.setAttribute("cy", it.ay.toFixed(1));
        }
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      applySize();
      renderFrame(performance.now(), 0);
    });
    resizeObserver.observe(container);

    renderFrame(performance.now(), 0);
    const loop = createVisibilityAwareLoop(container, renderFrame);

    return () => {
      loop.dispose();
      resizeObserver.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      renderer.domElement.removeEventListener(
        "webglcontextlost",
        onContextLost,
        false
      );
      disposeThreeResources(scene, renderer, disposables);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      handlesRef.current = null;
    };
  }, []);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const orb = orbitRef.current;
    orb.dragging = true;
    orb.lastX = e.clientX;
    orb.lastY = e.clientY;
    orb.idleTimer = 0;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const orb = orbitRef.current;
    if (!orb.dragging) return;
    const dx = e.clientX - orb.lastX;
    const dy = e.clientY - orb.lastY;
    orb.lastX = e.clientX;
    orb.lastY = e.clientY;
    orb.targetTheta -= dx * 0.009;
    orb.targetPhi = Math.max(0.56, Math.min(1.22, orb.targetPhi - dy * 0.007));
    orb.idleTimer = 0;
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    orbitRef.current.dragging = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if released
    }
  }

  function onDoubleClick() {
    const orb = orbitRef.current;
    orb.targetTheta = DEFAULT_THETA;
    orb.targetPhi = DEFAULT_PHI;
    orb.idleTimer = 0;
  }

  if (webglFailed) {
    return (
      <div className="floating-plinth flex h-[340px] min-h-[340px] w-full items-center justify-center bg-[var(--surface-birch)] p-4 text-center font-mono text-xs text-[var(--ink-secondary)]">
        3D view unavailable · Chamber {isExposed ? "open" : "sealed"}
      </div>
    );
  }

  const coreText = lens === "plain" ? "Bot Core" : "AGENT CORE";
  const shieldText = isExposed
    ? lens === "plain"
      ? "Shield Open"
      : "RING: OPEN"
    : lens === "plain"
      ? "Vault Locked"
      : "RING: SEALED";
  const extText = isExposed
    ? lens === "plain"
      ? "Outside Risk"
      : "EXT EGRESS"
    : killSwitchActive
      ? lens === "plain"
        ? "Tokens Cut"
        : "SESSIONS SEVERED"
      : lens === "plain"
        ? "Exit Blocked"
        : "SEVERED";

  return (
    <div
      data-xray={xrayMode ? "true" : "false"}
      className="floating-plinth glassbox-chamber-viewport relative h-[340px] min-h-[340px] w-full cursor-grab bg-[var(--surface-birch)] select-none active:cursor-grabbing"
      style={{ touchAction: "none" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
      role="img"
      aria-label={`Interactive 3D containment chamber. Status: ${isExposed ? "shield open" : "vault locked"}. Drag to rotate, double-click to reset view.`}
    >
      {/* Subtle radial-faded architectural drafting grid behind WebGL stage */}
      <div
        aria-hidden="true"
        className="arch-drafting-stage-grid pointer-events-none absolute inset-0 rounded-[17px]"
      />

      <div
        ref={containerRef}
        className="absolute inset-0 overflow-hidden rounded-[17px]"
      />

      {/* Architectural CAD Callout Leader Lines (Optical Blueprint Cyan in X-RAY mode) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[10] h-full w-full overflow-hidden rounded-[17px]"
      >
        {[0, 1, 2].map((idx) => (
          <g key={`chamber-leader-${idx}`}>
            <line
              ref={(el) => {
                leaderRefs.current[idx] = el;
              }}
              stroke={xrayMode ? "var(--xray-accent)" : "var(--cad-leader-idle)"}
              strokeWidth={xrayMode ? 1.25 : 0.9}
              strokeDasharray={xrayMode ? "3 2" : "2 2"}
            />
            <circle
              ref={(el) => {
                anchorDotRefs.current[idx] = el;
              }}
              r={xrayMode ? 2.3 : 1.8}
              fill={xrayMode ? "var(--xray-accent)" : "var(--cad-leader-idle)"}
            />
          </g>
        ))}
      </svg>

      {/* Projected Depth-Sorted Architectural Callouts (11px Geist Mono, 4px radius) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[17px]">
        <div
          ref={labelCoreRef}
          className="arch-callout absolute top-0 left-0 max-w-[138px] truncate whitespace-nowrap font-bold uppercase will-change-transform sm:max-w-none"
          style={{
            backgroundColor: "var(--ink)",
            color: "var(--surface)",
            borderColor: xrayMode ? "var(--xray-accent)" : "var(--ink)",
          }}
        >
          {coreText}
        </div>

        <div
          ref={labelShieldRef}
          className="arch-callout absolute top-0 left-0 flex max-w-[144px] items-center gap-1.5 whitespace-nowrap font-medium will-change-transform sm:max-w-none"
          style={{
            backgroundColor: "var(--surface)",
            color: "var(--ink)",
            borderColor: xrayMode
              ? "var(--xray-border-active)"
              : isExposed
                ? "var(--signal-amber-border)"
                : "var(--signal-green-border)",
          }}
        >
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-[1px]"
            style={{
              backgroundColor: isExposed
                ? "var(--signal-amber)"
                : "var(--signal-green)",
            }}
          />
          <span className="truncate">{shieldText}</span>
        </div>

        <div
          ref={labelExtRef}
          className="arch-callout absolute top-0 left-0 flex max-w-[144px] items-center gap-1.5 whitespace-nowrap font-medium will-change-transform sm:max-w-none"
          style={{
            backgroundColor: "var(--surface)",
            color: isExposed ? "var(--signal-red-text)" : "var(--signal-green)",
            borderColor: xrayMode
              ? "var(--xray-border-active)"
              : isExposed
                ? "var(--signal-red-border)"
                : "var(--signal-green-border)",
          }}
        >
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-[1px]"
            style={{
              backgroundColor: isExposed
                ? "var(--signal-red)"
                : "var(--signal-green)",
            }}
          />
          <span className="truncate">{extText}</span>
        </div>
      </div>

      {/* Architectural CAD + Crosshairs & Blueprint Coordinate Stamps */}
      <GlassboxViewportOverlay
        figureStamp="FIG 03 · CHAMBER"
        scaleStamp="CAD-VIEW // 1:1"
        xrayMode={xrayMode}
      />

      {/* Sleek X-RAY CAD Wireframe Toggle + DRAG TO ORBIT Control Cluster */}
      <StageOrbitXRayControls
        xrayMode={xrayMode}
        onToggleXRay={() => setXrayMode((v) => !v)}
        isDragging={isDragging}
        figureLabel="FIG 3 Containment Chamber"
      />

      {xrayMode && (
        <XRayTelemetryChip
          ttlText={ttlTelemetry || (isExposed ? "TTL STATIC" : "TTL 60m OIDC")}
          pathText={
            privilegePathTelemetry ||
            (isExposed ? "SHIELD OPEN · EGRESS PATH LIVE" : "VAULT SEALED · EGRESS SEVERED")
          }
          isSafe={!isExposed}
        />
      )}
    </div>
  );
});
