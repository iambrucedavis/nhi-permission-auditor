"use client";

import { memo, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  GlassboxViewportOverlay,
  StageOrbitXRayControls,
  XRayTelemetryChip,
  type TopologyTarget,
} from "./AssemblyFigures";
import {
  LOCKDOWN_CHOREOGRAPHY_MS,
  TELEMETRY_HIGHLIGHT_MS,
  easeMechanicalSpring,
  resolveChoreographyStartTime,
} from "@/lib/motion";
import {
  createVisibilityAwareLoop,
  disposeThreeResources,
} from "@/lib/webgl-utils";

interface InjectionBannerState {
  step: 1 | 2 | 3;
  text: string;
  tone: "amber" | "danger" | "safe";
}

interface AccessTopology3DProps {
  targets: [TopologyTarget, TopologyTarget, TopologyTarget, TopologyTarget];
  /** Dynamic center hub label reflecting active enterprise workload or principal */
  hubLabel?: string;
  /** Discovery connector source pill shown on the 3D topology stage */
  discoverySource?: string;
  attackChain?: number[]; // Ordered node indices showing toxic multi-hop path
  /** Satellite node indices (0..3) cross-highlighted from the audit findings list */
  highlightedNodes?: number[] | null;
  /** Optional short label for the active cross-highlighted finding */
  activeFindingLabel?: string | null;
  /** Shared monotonic transition epoch synchronizing lockdown choreography across FIG 1/2/3 */
  transitionEpoch?: number;
  /** Optional faster snap duration (e.g., 350ms when triggered by Emergency Kill Switch) */
  snapDurationMs?: number;
  /** Prompt injection 3-step replay phase (0 = idle, 1 = ingress, 2 = escalate/intercept, 3 = exfil/blocked) */
  injectionPhase?: 0 | 1 | 2 | 3;
  /** Monotonic counter to restart 3D injection orb timeline cleanly */
  injectionReplayEpoch?: number;
  /** Status banner rendered cleanly at bottom of FIG 1 during injection replay */
  injectionBanner?: InjectionBannerState | null;
  /** Internal token TTL string revealed in CAD X-RAY mode */
  ttlTelemetry?: string;
  /** Internal privilege path summary revealed in CAD X-RAY mode */
  privilegePathTelemetry?: string;
  /** Optional controlled X-RAY wireframe mode (used by Recruiter Tour automation) */
  xrayMode?: boolean;
  /** Optional callback when user toggles X-RAY mode */
  onXrayChange?: (next: boolean) => void;
  isCritical: boolean;
  lockdownSimulated: boolean;
  isDark: boolean;
}

interface RingChoreo {
  fromInner: number;
  toInner: number;
  fromOuter: number;
  toOuter: number;
  fromOpacity: number;
  toOpacity: number;
  startTime: number;
  duration: number;
}

interface NodeFocusState {
  current: number; // -1 = dimmed, 0 = neutral, +1 = highlighted
  from: number;
  target: number;
  startTime: number;
  duration: number;
}

interface DynamicSceneRefs {
  hubMat: THREE.MeshStandardMaterial;
  hubCapMat: THREE.MeshStandardMaterial;
  hubEdgeMat: THREE.LineBasicMaterial;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  outerRingMesh: THREE.Line;
  outerRingMat: THREE.LineBasicMaterial;
  gridMat: THREE.LineBasicMaterial;
  satGroups: THREE.Group[];
  satMats: THREE.MeshStandardMaterial[];
  satCapMats: THREE.MeshStandardMaterial[];
  satEdgeMats: THREE.LineBasicMaterial[];
  satHighlightRings: THREE.Mesh[];
  satHighlightMats: THREE.MeshBasicMaterial[];
  anchorMats: THREE.LineBasicMaterial[];
  beamMats: THREE.LineBasicMaterial[];
  beamConduitMeshes: THREE.Mesh[];
  beamConduitMats: THREE.MeshBasicMaterial[];
  packetMeshes: THREE.Mesh[];
  packetMats: THREE.MeshBasicMaterial[];
  packetStates: { targetIdx: number; phase: number; speed: number; exposed: boolean }[];
  chainLine: THREE.Line;
  chainMat: THREE.LineBasicMaterial;
  chainPulse: THREE.Mesh;
  chainPulseMat: THREE.MeshBasicMaterial;
  chainPoints: THREE.Vector3[];
  injOrb: THREE.Mesh;
  injOrbMat: THREE.MeshBasicMaterial;
  injReboundRing: THREE.Mesh;
  injReboundMat: THREE.MeshBasicMaterial;
  injPhase: 0 | 1 | 2 | 3;
  injPhaseStart: number;
  injChainIndices: [number, number, number];
  ringAnim: RingChoreo;
  nodeFocus: NodeFocusState[];
  baseSatExposed: boolean[];
  baseHubColor: number;
  effectiveSafe: boolean;
  isDark: boolean;
  xrayMode: boolean;
  xrayGroup: THREE.Group;
  xrayHubCore: THREE.Mesh;
  xrayCoreMat: THREE.MeshBasicMaterial;
  xrayPathMat: THREE.LineBasicMaterial;
  xraySpinesMat: THREE.LineBasicMaterial;
}

const SAT_COORDS: [number, number, number][] = [
  [-2.15, 0.15, -1.55],
  [2.15, 0.15, -1.55],
  [-2.15, 0.15, 1.55],
  [2.15, 0.15, 1.55],
];

const FLOOR_Y = -0.82;
const INNER_RING_EXPOSED = 1.0;
const INNER_RING_LOCKED = 0.68;
const OUTER_RING_EXPOSED = 1.0;
const OUTER_RING_LOCKED = 0.78;

export const AccessTopology3D = memo(function AccessTopology3D({
  targets,
  hubLabel,
  discoverySource,
  attackChain,
  highlightedNodes,
  activeFindingLabel,
  transitionEpoch,
  snapDurationMs,
  injectionPhase = 0,
  injectionReplayEpoch = 0,
  injectionBanner = null,
  ttlTelemetry,
  privilegePathTelemetry,
  xrayMode: controlledXray,
  onXrayChange,
  isCritical,
  lockdownSimulated,
  isDark,
}: AccessTopology3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hubLabelRef = useRef<HTMLDivElement | null>(null);
  const satLeaderRefs = useRef<(SVGLineElement | null)[]>([]);
  const satAnchorDotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const hubLeaderRef = useRef<SVGLineElement | null>(null);
  const hubAnchorDotRef = useRef<SVGCircleElement | null>(null);
  const sceneRefs = useRef<DynamicSceneRefs | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [internalXray, setInternalXray] = useState(false);
  const xrayMode = controlledXray ?? internalXray;
  const toggleXrayMode = () => {
    const next = !xrayMode;
    if (onXrayChange) {
      onXrayChange(next);
    } else {
      setInternalXray(next);
    }
  };

  // Orbit control state kept in refs for zero-rerender 60fps frames
  // Default angle avoids diagonal node alignment behind the central hub
  const orbitRef = useRef({
    theta: 0.26,
    phi: 0.96,
    radius: 8.6,
    targetTheta: 0.26,
    targetPhi: 0.96,
    dragging: false,
    lastX: 0,
    lastY: 0,
    idleTimer: 0,
  });

  const latestPropsRef = useRef({
    targets,
    attackChain,
    highlightedNodes,
    transitionEpoch,
    isCritical,
    lockdownSimulated,
    isDark,
    xrayMode,
  });
  useEffect(() => {
    latestPropsRef.current = {
      targets,
      attackChain,
      highlightedNodes,
      transitionEpoch,
      isCritical,
      lockdownSimulated,
      isDark,
      xrayMode,
    };
  }, [
    targets,
    attackChain,
    highlightedNodes,
    transitionEpoch,
    isCritical,
    lockdownSimulated,
    isDark,
    xrayMode,
  ]);

  // Apply live color, lockdown choreography, and attack chain changes without recreating WebGL
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    const effectiveCrit = isCritical && !lockdownSimulated;
    const effectiveSafe = !effectiveCrit;
    const redHex = isDark ? 0xff453a : 0xd93829;
    const greenHex = isDark ? 0x32d74b : 0x247a4b;
    const accentHex = effectiveCrit ? redHex : greenHex;
    const hubBodyHex = isDark ? 0x26262c : 0x1a1a1d;
    const satBodyHex = isDark ? 0x222227 : 0xffffff;
    const edgeHex = isDark ? 0xe5e5ea : 0x18181b;
    const xrayEdgeHex = isDark ? 0x38bdf8 : 0x0284c7;
    const gridHex = isDark ? 0x3a3a44 : 0x9b998f;

    refs.xrayMode = xrayMode;
    refs.xrayGroup.visible = xrayMode;
    refs.xrayCoreMat.color.setHex(effectiveSafe ? greenHex : accentHex);
    refs.xrayPathMat.color.setHex(xrayEdgeHex);
    refs.xraySpinesMat.color.setHex(xrayEdgeHex);

    refs.hubMat.color.setHex(xrayMode ? xrayEdgeHex : hubBodyHex);
    refs.hubMat.transparent = true;
    refs.hubMat.opacity = xrayMode ? (isDark ? 0.14 : 0.12) : 1;
    refs.hubMat.depthWrite = !xrayMode;
    refs.hubCapMat.color.setHex(accentHex);
    refs.hubCapMat.emissive.setHex(accentHex);
    refs.hubCapMat.emissiveIntensity = isDark ? 0.42 : 0.16;
    refs.hubCapMat.transparent = xrayMode;
    refs.hubCapMat.opacity = xrayMode ? 0.35 : 1;
    refs.hubEdgeMat.color.setHex(xrayMode ? xrayEdgeHex : edgeHex);
    refs.hubEdgeMat.opacity = xrayMode ? 0.96 : 0.85;
    refs.ringMat.color.setHex(accentHex);
    refs.outerRingMat.color.setHex(accentHex);
    refs.outerRingMat.opacity = isDark ? 0.38 : 0.3;
    refs.gridMat.color.setHex(xrayMode ? xrayEdgeHex : gridHex);
    refs.gridMat.opacity = xrayMode ? (isDark ? 0.34 : 0.28) : isDark ? 0.3 : 0.24;

    // Schedule synchronized mechanical-spring ring contraction/expansion
    const targetInner = effectiveSafe ? INNER_RING_LOCKED : INNER_RING_EXPOSED;
    const targetOuter = effectiveSafe ? OUTER_RING_LOCKED : OUTER_RING_EXPOSED;
    const targetRingOpacity = effectiveSafe ? 0.9 : 0.56;
    if (
      Math.abs(refs.ringAnim.toInner - targetInner) > 0.001 ||
      refs.effectiveSafe !== effectiveSafe
    ) {
      refs.ringAnim = {
        fromInner: refs.ringMesh.scale.x,
        toInner: targetInner,
        fromOuter: refs.outerRingMesh.scale.x,
        toOuter: targetOuter,
        fromOpacity: refs.ringMat.opacity,
        toOpacity: targetRingOpacity,
        startTime: resolveChoreographyStartTime(transitionEpoch),
        duration: snapDurationMs ?? LOCKDOWN_CHOREOGRAPHY_MS,
      };
    }

    refs.baseHubColor = accentHex;
    refs.effectiveSafe = effectiveSafe;
    refs.isDark = isDark;

    targets.forEach((t, idx) => {
      const exposed = t.exposed && !lockdownSimulated;
      const nodeColor = exposed ? redHex : greenHex;
      refs.baseSatExposed[idx] = exposed;
      refs.satMats[idx].color.setHex(xrayMode ? xrayEdgeHex : satBodyHex);
      refs.satMats[idx].depthWrite = !xrayMode;
      refs.satCapMats[idx].color.setHex(nodeColor);
      refs.satCapMats[idx].emissive.setHex(nodeColor);
      refs.satEdgeMats[idx].color.setHex(
        xrayMode ? xrayEdgeHex : exposed ? nodeColor : edgeHex
      );
      refs.satEdgeMats[idx].opacity = xrayMode ? 0.96 : exposed ? 0.95 : 0.72;
      refs.satHighlightMats[idx].color.setHex(nodeColor);
      refs.anchorMats[idx].color.setHex(xrayMode ? xrayEdgeHex : edgeHex);
      refs.beamMats[idx].color.setHex(nodeColor);
      refs.beamConduitMats[idx].color.setHex(nodeColor);
    });

    refs.packetStates.forEach((ps, pIdx) => {
      const exposed = targets[ps.targetIdx]?.exposed && !lockdownSimulated;
      ps.exposed = exposed;
      refs.packetMeshes[pIdx].visible = exposed;
      refs.packetMats[pIdx].color.setHex(redHex);
    });

    // Update toxic multi-hop attack chain geometry & visibility
    const showChain =
      !lockdownSimulated &&
      Array.isArray(attackChain) &&
      attackChain.length >= 2 &&
      isCritical;
    refs.chainLine.visible = showChain;
    refs.chainPulse.visible = showChain;
    refs.chainMat.color.setHex(redHex);
    refs.chainPulseMat.color.setHex(isDark ? 0xff7b72 : 0xb92b1e);
    if (showChain && attackChain) {
      const pts = attackChain
        .filter((i) => i >= 0 && i < SAT_COORDS.length)
        .map((i) => {
          const [x, y, z] = SAT_COORDS[i];
          return new THREE.Vector3(x, y + 0.42, z);
        });
      // Inject central hub pass cleanly between hop 0 and hop 1
      if (pts.length >= 2) {
        pts.splice(1, 0, new THREE.Vector3(0, 0.72, 0));
      }
      refs.chainPoints = pts;
      const nextChainGeo = new THREE.BufferGeometry().setFromPoints(
        pts.length >= 2
          ? pts
          : [new THREE.Vector3(0, 0.72, 0), new THREE.Vector3(0, 0.72, 0)]
      );
      refs.chainLine.geometry.dispose();
      refs.chainLine.geometry = nextChainGeo;
    }
  }, [
    targets,
    attackChain,
    transitionEpoch,
    snapDurationMs,
    isCritical,
    lockdownSimulated,
    isDark,
    xrayMode,
  ]);

  // Synchronize 3-step Prompt Injection Replay orb & perimeter rebound shockwave
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.injPhase = injectionPhase;
    refs.injPhaseStart = performance.now();
    const c = Array.isArray(attackChain) && attackChain.length >= 2 ? attackChain : [0, 1, 3];
    refs.injChainIndices = [
      c[0] ?? 0,
      c[1] ?? 1,
      c[2] ?? c[0] ?? 3,
    ];
    if (injectionPhase === 0) {
      refs.injOrb.visible = false;
      refs.injReboundRing.visible = false;
    }
  }, [injectionPhase, injectionReplayEpoch, attackChain]);

  // Synchronize cross-highlighted finding nodes into smooth 3D focus/dim targets
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const now = performance.now();
    const hasFilter =
      Array.isArray(highlightedNodes) && highlightedNodes.length > 0;
    const activeSet = new Set(hasFilter ? highlightedNodes : []);

    refs.nodeFocus.forEach((nf, idx) => {
      const nextTarget = hasFilter ? (activeSet.has(idx) ? 1 : -1) : 0;
      if (Math.abs(nf.target - nextTarget) > 0.001) {
        nf.from = nf.current;
        nf.target = nextTarget;
        nf.startTime = now;
        nf.duration = TELEMETRY_HIGHLIGHT_MS;
      }
    });
  }, [highlightedNodes]);

  // Initialize Three.js WebGL scene once per mount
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
    const camera = new THREE.PerspectiveCamera(36, 1.4, 0.1, 100);

    // Architectural studio lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);
    const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d3c8, 0.55);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(5, 9, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    // Subtle architectural drafting floor grid
    const gridGroup = new THREE.Group();
    const gridMat = new THREE.LineBasicMaterial({
      color: 0x9b998f,
      transparent: true,
      opacity: 0.24,
    });
    const gridLinesVerts: number[] = [];
    const extent = 4;
    const step = 0.8;
    for (let i = -extent; i <= extent + 0.01; i += step) {
      gridLinesVerts.push(i, FLOOR_Y, -extent, i, FLOOR_Y, extent);
      gridLinesVerts.push(-extent, FLOOR_Y, i, extent, FLOOR_Y, i);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(gridLinesVerts, 3)
    );
    const gridMesh = new THREE.LineSegments(gridGeo, gridMat);
    gridGroup.add(gridMesh);
    scene.add(gridGroup);

    // Track disposables cleanly
    const disposables: { dispose: () => void }[] = [gridGeo, gridMat];

    // Central Floating AI Agent Hub
    const hubGroup = new THREE.Group();
    const hubGeo = new THREE.BoxGeometry(1.18, 0.9, 1.18);
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1d,
      roughness: 0.35,
      metalness: 0.2,
      transparent: true,
      opacity: 1,
    });
    const hubMesh = new THREE.Mesh(hubGeo, hubMat);
    hubGroup.add(hubMesh);

    const hubEdgesGeo = new THREE.EdgesGeometry(hubGeo);
    const hubEdgeMat = new THREE.LineBasicMaterial({
      color: 0x18181b,
      transparent: true,
      opacity: 0.85,
    });
    const hubEdges = new THREE.LineSegments(hubEdgesGeo, hubEdgeMat);
    hubGroup.add(hubEdges);

    // Illuminated colored status plate on top of central hub
    const hubCapGeo = new THREE.BoxGeometry(0.82, 0.09, 0.82);
    const hubCapMat = new THREE.MeshStandardMaterial({
      color: 0xd93829,
      emissive: 0xd93829,
      emissiveIntensity: 0.16,
      roughness: 0.28,
      metalness: 0.1,
    });
    const hubCap = new THREE.Mesh(hubCapGeo, hubCapMat);
    hubCap.position.y = 0.48;
    hubGroup.add(hubCap);

    // Vertical drop anchor beneath hub
    const hubDropGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -0.45, 0),
      new THREE.Vector3(0, FLOOR_Y, 0),
    ]);
    const hubDropMat = new THREE.LineBasicMaterial({
      color: 0x6e6e73,
      transparent: true,
      opacity: 0.38,
    });
    hubGroup.add(new THREE.Line(hubDropGeo, hubDropMat));

    hubGroup.position.set(0, 0.32, 0);
    scene.add(hubGroup);
    disposables.push(
      hubGeo,
      hubMat,
      hubEdgesGeo,
      hubEdgeMat,
      hubCapGeo,
      hubCapMat,
      hubDropGeo,
      hubDropMat
    );

    // Orbiting Perimeter Ring (horizontal architectural halo)
    const ringGeo = new THREE.TorusGeometry(1.75, 0.025, 14, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.56,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.24;
    scene.add(ringMesh);

    // Secondary tilted wireframe orbital track
    const outerCirclePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      outerCirclePts.push(
        new THREE.Vector3(Math.cos(a) * 2.02, 0, Math.sin(a) * 2.02)
      );
    }
    const outerGeo = new THREE.BufferGeometry().setFromPoints(outerCirclePts);
    const outerRingMat = new THREE.LineBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.3,
    });
    const outerRingMesh = new THREE.Line(outerGeo, outerRingMat);
    outerRingMesh.rotation.z = 0.14;
    outerRingMesh.position.y = 0.24;
    scene.add(outerRingMesh);
    disposables.push(ringGeo, ringMat, outerGeo, outerRingMat);

    // 4 Elevated Satellite System Cubes + Telemetry Highlight Collars & Beam Conduits
    const satGeo = new THREE.BoxGeometry(0.84, 0.54, 0.84);
    const satEdgesGeo = new THREE.EdgesGeometry(satGeo);
    const satCapGeo = new THREE.BoxGeometry(0.56, 0.06, 0.56);
    const satHighlightGeo = new THREE.TorusGeometry(0.66, 0.026, 12, 48);
    const satMats: THREE.MeshStandardMaterial[] = [];
    const satCapMats: THREE.MeshStandardMaterial[] = [];
    const satEdgeMats: THREE.LineBasicMaterial[] = [];
    const satHighlightRings: THREE.Mesh[] = [];
    const satHighlightMats: THREE.MeshBasicMaterial[] = [];
    const anchorMats: THREE.LineBasicMaterial[] = [];
    const beamMats: THREE.LineBasicMaterial[] = [];
    const beamConduitMeshes: THREE.Mesh[] = [];
    const beamConduitMats: THREE.MeshBasicMaterial[] = [];
    const satGroups: THREE.Group[] = [];
    disposables.push(satGeo, satEdgesGeo, satCapGeo, satHighlightGeo);

    const upVec = new THREE.Vector3(0, 1, 0);
    const beamOrigin = new THREE.Vector3(0, 0.3, 0);

    SAT_COORDS.forEach(([x, y, z]) => {
      const g = new THREE.Group();
      const sMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.42,
        metalness: 0.06,
        transparent: true,
        opacity: 1,
      });
      const sMesh = new THREE.Mesh(satGeo, sMat);
      g.add(sMesh);

      const eMat = new THREE.LineBasicMaterial({
        color: 0x18181b,
        transparent: true,
        opacity: 0.85,
      });
      g.add(new THREE.LineSegments(satEdgesGeo, eMat));

      const cMat = new THREE.MeshStandardMaterial({
        color: 0xd93829,
        emissive: 0xd93829,
        emissiveIntensity: 0.14,
        roughness: 0.3,
        transparent: true,
        opacity: 1,
      });
      const cMesh = new THREE.Mesh(satCapGeo, cMat);
      cMesh.position.y = 0.3;
      g.add(cMesh);

      // Architectural cross-highlight collar ring around satellite
      const hMat = new THREE.MeshBasicMaterial({
        color: 0xd93829,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const hRing = new THREE.Mesh(satHighlightGeo, hMat);
      hRing.rotation.x = Math.PI / 2;
      hRing.position.y = -0.22;
      hRing.scale.set(0.75, 0.75, 1);
      hRing.visible = false;
      g.add(hRing);

      // Floor anchor post
      const aGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -0.27, 0),
        new THREE.Vector3(0, FLOOR_Y - y, 0),
      ]);
      const aMat = new THREE.LineBasicMaterial({
        color: 0x18181b,
        transparent: true,
        opacity: 0.25,
      });
      g.add(new THREE.Line(aGeo, aMat));
      disposables.push(sMat, eMat, cMat, hMat, aGeo, aMat);

      g.position.set(x, y, z);
      scene.add(g);
      satGroups.push(g);
      satMats.push(sMat);
      satCapMats.push(cMat);
      satEdgeMats.push(eMat);
      satHighlightRings.push(hRing);
      satHighlightMats.push(hMat);
      anchorMats.push(aMat);

      // Connector hairline beam from hub center to satellite center
      const satPos = new THREE.Vector3(x, y, z);
      const bGeo = new THREE.BufferGeometry().setFromPoints([
        beamOrigin.clone(),
        satPos.clone(),
      ]);
      const bMat = new THREE.LineBasicMaterial({
        color: 0xd93829,
        transparent: true,
        opacity: 0.85,
      });
      const bLine = new THREE.Line(bGeo, bMat);
      scene.add(bLine);
      disposables.push(bGeo, bMat);
      beamMats.push(bMat);

      // Volumetric luminous beam conduit illuminated when finding cross-highlights this node
      const dir = new THREE.Vector3().subVectors(satPos, beamOrigin);
      const len = dir.length();
      const conduitGeo = new THREE.CylinderGeometry(0.028, 0.028, len, 10, 1, true);
      const conduitMat = new THREE.MeshBasicMaterial({
        color: 0xd93829,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const conduitMesh = new THREE.Mesh(conduitGeo, conduitMat);
      conduitMesh.position.copy(beamOrigin).addScaledVector(dir, 0.5);
      conduitMesh.quaternion.setFromUnitVectors(upVec, dir.clone().normalize());
      conduitMesh.visible = false;
      scene.add(conduitMesh);
      disposables.push(conduitGeo, conduitMat);
      beamConduitMeshes.push(conduitMesh);
      beamConduitMats.push(conduitMat);
    });

    // Animated 3D Data Packets (2 per satellite beam, sharing 1 material per satellite pair)
    const packetGeo = new THREE.SphereGeometry(0.085, 14, 14);
    const packetMeshes: THREE.Mesh[] = [];
    const packetMats: THREE.MeshBasicMaterial[] = [];
    const packetStates: DynamicSceneRefs["packetStates"] = [];
    disposables.push(packetGeo);

    SAT_COORDS.forEach((_, targetIdx) => {
      const sharedSatPacketMat = new THREE.MeshBasicMaterial({
        color: 0xd93829,
        transparent: true,
        opacity: 1,
      });
      disposables.push(sharedSatPacketMat);
      for (let j = 0; j < 2; j++) {
        const pMesh = new THREE.Mesh(packetGeo, sharedSatPacketMat);
        scene.add(pMesh);
        packetMeshes.push(pMesh);
        packetMats.push(sharedSatPacketMat);
        packetStates.push({
          targetIdx,
          phase: j * 0.5 + targetIdx * 0.17,
          speed: 0.42 + (targetIdx % 2) * 0.08,
          exposed: true,
        });
      }
    });

    // Toxic Multi-Hop Attack Chain Line + Pulse Marker
    const chainGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.72, 0),
      new THREE.Vector3(0, 0.72, 0),
    ]);
    const chainMat = new THREE.LineBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.95,
    });
    const chainLine = new THREE.Line(chainGeo, chainMat);
    chainLine.visible = false;
    scene.add(chainLine);

    const chainPulseGeo = new THREE.SphereGeometry(0.115, 16, 16);
    const chainPulseMat = new THREE.MeshBasicMaterial({
      color: 0xb92b1e,
      transparent: true,
      opacity: 1,
    });
    const chainPulse = new THREE.Mesh(chainPulseGeo, chainPulseMat);
    chainPulse.visible = false;
    scene.add(chainPulse);

    // 1-Click Prompt Injection Replay Orb + Perimeter Rebound Shockwave
    const injOrbGeo = new THREE.SphereGeometry(0.165, 20, 20);
    const injOrbMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 1,
    });
    const injOrb = new THREE.Mesh(injOrbGeo, injOrbMat);
    injOrb.visible = false;
    scene.add(injOrb);

    const injReboundGeo = new THREE.RingGeometry(1.18, 1.34, 48);
    const injReboundMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const injReboundRing = new THREE.Mesh(injReboundGeo, injReboundMat);
    injReboundRing.rotation.x = -Math.PI / 2;
    injReboundRing.position.y = 0.08;
    injReboundRing.visible = false;
    scene.add(injReboundRing);

    // X-RAY Architectural CAD Internal Token TTL Core & Privilege Routing Lattice
    const xrayGroup = new THREE.Group();
    xrayGroup.visible = false;

    const xrayCoreGeo = new THREE.OctahedronGeometry(0.32, 0);
    const xrayCoreMat = new THREE.MeshBasicMaterial({
      color: 0xd93829,
      wireframe: true,
      transparent: true,
      opacity: 0.92,
    });
    const xrayHubCore = new THREE.Mesh(xrayCoreGeo, xrayCoreMat);
    xrayHubCore.position.set(0, 0.32, 0);
    xrayGroup.add(xrayHubCore);

    const xraySpinesVerts: number[] = [
      // Vertical TTL spine through central hub to floor datum
      0, FLOOR_Y, 0, 0, 0.92, 0,
      // Horizontal internal cross-axes inside hub
      -0.55, 0.32, 0, 0.55, 0.32, 0,
      0, 0.32, -0.55, 0, 0.32, 0.55,
    ];
    const xrayPathVerts: number[] = [];
    const satInnerCoreGeo = new THREE.OctahedronGeometry(0.16, 0);
    SAT_COORDS.forEach(([x, y, z]) => {
      const innerNode = new THREE.Mesh(satInnerCoreGeo, xrayCoreMat);
      innerNode.position.set(x, y, z);
      xrayGroup.add(innerNode);
      // Direct internal privilege routing conduit from hub core to satellite internal core
      xrayPathVerts.push(0, 0.32, 0, x, y, z);
      // Internal vertical TTL drop bus inside each satellite
      xraySpinesVerts.push(x, FLOOR_Y, z, x, y + 0.34, z);
    });
    const xraySpinesGeo = new THREE.BufferGeometry();
    xraySpinesGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(xraySpinesVerts, 3)
    );
    const xraySpinesMat = new THREE.LineBasicMaterial({
      color: 0x0369a1,
      transparent: true,
      opacity: 0.72,
    });
    xrayGroup.add(new THREE.LineSegments(xraySpinesGeo, xraySpinesMat));

    const xrayPathGeo = new THREE.BufferGeometry();
    xrayPathGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(xrayPathVerts, 3)
    );
    const xrayPathMat = new THREE.LineBasicMaterial({
      color: 0x0369a1,
      transparent: true,
      opacity: 0.85,
    });
    xrayGroup.add(new THREE.LineSegments(xrayPathGeo, xrayPathMat));
    scene.add(xrayGroup);

    disposables.push(
      chainMat,
      chainPulseGeo,
      chainPulseMat,
      injOrbGeo,
      injOrbMat,
      injReboundGeo,
      injReboundMat,
      xrayCoreGeo,
      xrayCoreMat,
      satInnerCoreGeo,
      xraySpinesGeo,
      xraySpinesMat,
      xrayPathGeo,
      xrayPathMat
    );

    // Apply initial props immediately before first frame
    const initProps = latestPropsRef.current;
    const initEffectiveCrit = initProps.isCritical && !initProps.lockdownSimulated;
    const initEffectiveSafe = !initEffectiveCrit;
    const initInnerScale = initEffectiveSafe
      ? INNER_RING_LOCKED
      : INNER_RING_EXPOSED;
    const initOuterScale = initEffectiveSafe
      ? OUTER_RING_LOCKED
      : OUTER_RING_EXPOSED;
    const initRingOpacity = initEffectiveSafe ? 0.9 : 0.56;

    ringMesh.scale.set(initInnerScale, initInnerScale, 1);
    outerRingMesh.scale.set(initOuterScale, initOuterScale, initOuterScale);

    const initNow = performance.now();
    const initHighlightSet = new Set(
      Array.isArray(initProps.highlightedNodes) ? initProps.highlightedNodes : []
    );
    const initHasFilter = initHighlightSet.size > 0;

    sceneRefs.current = {
      hubMat,
      hubCapMat,
      hubEdgeMat,
      ringMesh,
      ringMat,
      outerRingMesh,
      outerRingMat,
      gridMat,
      satGroups,
      satMats,
      satCapMats,
      satEdgeMats,
      satHighlightRings,
      satHighlightMats,
      anchorMats,
      beamMats,
      beamConduitMeshes,
      beamConduitMats,
      packetMeshes,
      packetMats,
      packetStates,
      chainLine,
      chainMat,
      chainPulse,
      chainPulseMat,
      chainPoints: [],
      injOrb,
      injOrbMat,
      injReboundRing,
      injReboundMat,
      injPhase: 0,
      injPhaseStart: initNow,
      injChainIndices: [0, 1, 3],
      ringAnim: {
        fromInner: initInnerScale,
        toInner: initInnerScale,
        fromOuter: initOuterScale,
        toOuter: initOuterScale,
        fromOpacity: initRingOpacity,
        toOpacity: initRingOpacity,
        startTime: initNow,
        duration: LOCKDOWN_CHOREOGRAPHY_MS,
      },
      nodeFocus: SAT_COORDS.map((_, idx) => {
        const v = initHasFilter ? (initHighlightSet.has(idx) ? 1 : -1) : 0;
        return {
          current: v,
          from: v,
          target: v,
          startTime: initNow,
          duration: TELEMETRY_HIGHLIGHT_MS,
        };
      }),
      baseSatExposed: initProps.targets.map(
        (t) => t.exposed && !initProps.lockdownSimulated
      ),
      baseHubColor: 0xd93829,
      effectiveSafe: initEffectiveSafe,
      isDark: initProps.isDark,
      xrayMode: initProps.xrayMode,
      xrayGroup,
      xrayHubCore,
      xrayCoreMat,
      xrayPathMat,
      xraySpinesMat,
    };

    // Hydrate initial colors & geometries
    {
      const { targets: t0, isCritical: c0, lockdownSimulated: l0, isDark: d0 } =
        initProps;
      const effectiveCrit = c0 && !l0;
      const redHex = d0 ? 0xff453a : 0xd93829;
      const greenHex = d0 ? 0x32d74b : 0x247a4b;
      const accentHex = effectiveCrit ? redHex : greenHex;
      const hubBodyHex = d0 ? 0x26262c : 0x1a1a1d;
      const satBodyHex = d0 ? 0x222227 : 0xffffff;
      const edgeHex = d0 ? 0xe5e5ea : 0x18181b;
      const gridHex = d0 ? 0x3a3a44 : 0x9b998f;

      hubMat.color.setHex(hubBodyHex);
      hubCapMat.color.setHex(accentHex);
      hubCapMat.emissive.setHex(accentHex);
      hubCapMat.emissiveIntensity = d0 ? 0.42 : 0.16;
      hubEdgeMat.color.setHex(edgeHex);
      ringMat.color.setHex(accentHex);
      ringMat.opacity = initRingOpacity;
      outerRingMat.color.setHex(accentHex);
      gridMat.color.setHex(gridHex);
      gridMat.opacity = d0 ? 0.3 : 0.24;

      t0.forEach((t, idx) => {
        const exposed = t.exposed && !l0;
        const nodeColor = exposed ? redHex : greenHex;
        satMats[idx].color.setHex(satBodyHex);
        satCapMats[idx].color.setHex(nodeColor);
        satCapMats[idx].emissive.setHex(nodeColor);
        satCapMats[idx].emissiveIntensity = d0 ? 0.38 : 0.14;
        satEdgeMats[idx].color.setHex(exposed ? nodeColor : edgeHex);
        satHighlightMats[idx].color.setHex(nodeColor);
        beamMats[idx].color.setHex(nodeColor);
        beamMats[idx].opacity = exposed ? 0.92 : 0.45;
        beamConduitMats[idx].color.setHex(nodeColor);
      });
      packetStates.forEach((ps, pIdx) => {
        const exposed = t0[ps.targetIdx]?.exposed && !l0;
        ps.exposed = exposed;
        packetMeshes[pIdx].visible = exposed;
        packetMats[pIdx].color.setHex(redHex);
      });

      const initChain = initProps.attackChain;
      const showInitChain =
        !l0 && c0 && Array.isArray(initChain) && initChain.length >= 2;
      chainLine.visible = showInitChain;
      chainPulse.visible = showInitChain;
      chainMat.color.setHex(redHex);
      chainPulseMat.color.setHex(d0 ? 0xff7b72 : 0xb92b1e);
      if (showInitChain && initChain) {
        const pts = initChain
          .filter((i) => i >= 0 && i < SAT_COORDS.length)
          .map((i) => {
            const [x, y, z] = SAT_COORDS[i];
            return new THREE.Vector3(x, y + 0.42, z);
          });
        if (pts.length >= 2) pts.splice(1, 0, new THREE.Vector3(0, 0.72, 0));
        sceneRefs.current.chainPoints = pts;
        const initChainGeo = new THREE.BufferGeometry().setFromPoints(
          pts.length >= 2
            ? pts
            : [new THREE.Vector3(0, 0.72, 0), new THREE.Vector3(0, 0.72, 0)]
        );
        chainLine.geometry.dispose();
        chainLine.geometry = initChainGeo;
      }
    }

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
    };
    applySize();

    // Reusable scratch vectors (zero per-frame allocations)
    const projVec = new THREE.Vector3();
    const hubStart = new THREE.Vector3(0, 0.3, 0);
    const satEnd = new THREE.Vector3();
    const injHubPos = new THREE.Vector3(0, 0.72, 0);
    const injIngressOrigin = new THREE.Vector3();
    const injPerimeterPoint = new THREE.Vector3();
    const injTargetPos = new THREE.Vector3();
    const injEgressPos = new THREE.Vector3();
    const injDeflectDest = new THREE.Vector3();
    let elapsed = 0;

    const renderFrame = (now: number, dt: number) => {
      const orb = orbitRef.current;

      if (!reduceMotion) {
        elapsed += dt;
        if (!orb.dragging) {
          orb.idleTimer += dt;
          if (orb.idleTimer > 1.4) {
            orb.targetTheta += dt * 0.16;
          }
        }
      }

      // Smooth orbit damping
      orb.theta += (orb.targetTheta - orb.theta) * 0.1;
      orb.phi += (orb.targetPhi - orb.phi) * 0.1;

      const responsiveRadius = width < 420 ? orb.radius * 1.24 : orb.radius;
      camera.position.set(
        responsiveRadius * Math.sin(orb.phi) * Math.sin(orb.theta),
        responsiveRadius * Math.cos(orb.phi),
        responsiveRadius * Math.sin(orb.phi) * Math.cos(orb.theta)
      );
      camera.lookAt(0, 0.05, 0);

      // Gentle hub float & slow perimeter ring rotation
      if (!reduceMotion) {
        hubGroup.position.y = 0.32 + Math.sin(elapsed * 1.9) * 0.07;
        hubGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.12;
        outerRingMesh.rotation.y = -elapsed * 0.35;
        if (sceneRefs.current?.xrayHubCore) {
          sceneRefs.current.xrayHubCore.position.y = hubGroup.position.y;
          sceneRefs.current.xrayHubCore.rotation.y = elapsed * 0.65;
        }
      } else {
        hubGroup.position.y = 0.32;
        hubGroup.rotation.y = 0;
        if (sceneRefs.current?.xrayHubCore) {
          sceneRefs.current.xrayHubCore.position.y = 0.32;
          sceneRefs.current.xrayHubCore.rotation.y = 0;
        }
      }

      const refs = sceneRefs.current;
      if (refs) {
        // Synchronized lockdown perimeter ring contraction (cubic-bezier(0.22, 1, 0.36, 1))
        const ra = refs.ringAnim;
        const ringT = reduceMotion
          ? 1
          : Math.min(1, Math.max(0, (now - ra.startTime) / ra.duration));
        const ringEase = reduceMotion ? 1 : easeMechanicalSpring(ringT);
        const curInner = ra.fromInner + (ra.toInner - ra.fromInner) * ringEase;
        const curOuter = ra.fromOuter + (ra.toOuter - ra.fromOuter) * ringEase;
        ringMesh.scale.set(curInner, curInner, 1);
        outerRingMesh.scale.set(curOuter, curOuter, curOuter);
        ringMat.opacity =
          ra.fromOpacity + (ra.toOpacity - ra.fromOpacity) * ringEase;

        // Per-node finding-to-3D cross-highlight & dimming choreography
        let anyHighlighted = false;
        for (let i = 0; i < refs.nodeFocus.length; i++) {
          const nf = refs.nodeFocus[i];
          const ft = reduceMotion
            ? 1
            : Math.min(1, Math.max(0, (now - nf.startTime) / nf.duration));
          const fe = reduceMotion ? 1 : easeMechanicalSpring(ft);
          nf.current = nf.from + (nf.target - nf.from) * fe;

          const f = nf.current; // -1 (dimmed) .. 0 (neutral) .. +1 (highlighted)
          if (f > 0.05) anyHighlighted = true;
          const posF = Math.max(0, f);
          const dimF = Math.max(0, -f);
          const exposed = refs.baseSatExposed[i];
          const [bx, by, bz] = SAT_COORDS[i];

          // Subtle scale + elevation lift on active satellite node
          const satScale = 1 + posF * 0.13 - dimF * 0.04;
          const satLift = posF * 0.16;
          refs.satGroups[i].scale.set(satScale, satScale, satScale);
          refs.satGroups[i].position.set(bx, by + satLift, bz);

          // Opacity & emissive emphasis vs. subtle dimming (preserving CAD translucency in X-RAY mode)
          const xrayShellOpacity = refs.isDark ? 0.14 : 0.12;
          const bodyOpacity = refs.xrayMode
            ? Math.max(0.05, xrayShellOpacity * (1 - dimF * 0.5))
            : 1 - dimF * 0.68;
          refs.satMats[i].opacity = bodyOpacity;
          refs.satCapMats[i].opacity = refs.xrayMode
            ? 0.42 * (1 - dimF * 0.5)
            : 1 - dimF * 0.65;
          const baseEmissive = refs.isDark ? 0.38 : 0.14;
          const peakEmissive = refs.isDark ? 0.92 : 0.52;
          refs.satCapMats[i].emissiveIntensity =
            baseEmissive +
            posF * (peakEmissive - baseEmissive) -
            dimF * baseEmissive * 0.65;

          const baseEdgeOp = exposed ? 0.95 : 0.65;
          refs.satEdgeMats[i].opacity = Math.max(
            0.16,
            baseEdgeOp + posF * (1 - baseEdgeOp) - dimF * (baseEdgeOp - 0.18)
          );
          refs.anchorMats[i].opacity = Math.max(
            0.08,
            0.25 + posF * 0.35 - dimF * 0.17
          );

          const baseBeamOp = exposed ? 0.92 : 0.45;
          refs.beamMats[i].opacity = Math.max(
            0.1,
            baseBeamOp + posF * (1 - baseBeamOp) - dimF * (baseBeamOp - 0.12)
          );

          // Luminous volumetric beam conduit & architectural collar ring on active nodes
          const conduitMesh = refs.beamConduitMeshes[i];
          const conduitMat = refs.beamConduitMats[i];
          const hRing = refs.satHighlightRings[i];
          const hMat = refs.satHighlightMats[i];
          if (posF > 0.01) {
            const pulse = reduceMotion ? 0 : Math.sin(elapsed * 4.5 + i) * 0.04;
            conduitMesh.visible = true;
            conduitMat.opacity = posF * (refs.isDark ? 0.68 : 0.52);
            const rScale = 0.8 + posF * 0.34 + pulse;
            hRing.visible = true;
            hRing.scale.set(rScale, rScale, 1);
            hMat.opacity = posF * (refs.isDark ? 0.88 : 0.72);
          } else {
            conduitMesh.visible = false;
            conduitMat.opacity = 0;
            hRing.visible = false;
            hMat.opacity = 0;
          }
        }

        // Gently attenuate background chain overlay while a single finding is focused
        refs.chainMat.opacity = anyHighlighted ? 0.28 : 0.95;
        refs.chainPulseMat.opacity = anyHighlighted ? 0.3 : 1;

        // Animate 3D data packets along exposed beams
        const { packetStates: pStates, packetMeshes: pMeshes, packetMats: pMats } =
          refs;
        for (let i = 0; i < pStates.length; i++) {
          const ps = pStates[i];
          const mesh = pMeshes[i];
          if (!ps.exposed) continue;
          if (!reduceMotion) {
            ps.phase = ((ps.phase + dt * ps.speed) % 1 + 1) % 1;
          }
          const nf = refs.nodeFocus[ps.targetIdx]?.current ?? 0;
          const posF = Math.max(0, nf);
          const dimF = Math.max(0, -nf);
          const pScale = 1 + posF * 0.35 - dimF * 0.25;
          mesh.scale.set(pScale, pScale, pScale);
          pMats[i].opacity = 1 - dimF * 0.76;

          const [sx, sy, sz] = SAT_COORDS[ps.targetIdx];
          satEnd.set(sx, sy + posF * 0.16, sz);
          mesh.position.lerpVectors(hubStart, satEnd, ps.phase);
          mesh.position.y += Math.sin(ps.phase * Math.PI) * 0.14;
        }

        // Advance 1-Click 3-Step Prompt Injection Replay Orb & Perimeter Rebound
        if (refs.injPhase > 0) {
          if (reduceMotion) {
            refs.injOrb.visible = false;
            refs.injReboundRing.visible = false;
          } else {
            const pT = Math.min(1, Math.max(0, (now - refs.injPhaseStart) / 1050));
            const easeP = easeMechanicalSpring(pT);
            const [i0, i1, i2] = refs.injChainIndices;
            const n0 = SAT_COORDS[i0] ?? SAT_COORDS[0];
            const n1 = SAT_COORDS[i1] ?? SAT_COORDS[1];
            const n2 = SAT_COORDS[i2] ?? SAT_COORDS[3];
            injIngressOrigin.set(n0[0] * 1.45, n0[1] + 0.65, n0[2] * 1.45);
            injPerimeterPoint.set(n0[0] * 0.62, 0.56, n0[2] * 0.62);
            injTargetPos.set(n1[0], n1[1] + 0.48, n1[2]);
            injEgressPos.set(n2[0], n2[1] + 0.52, n2[2]);

            refs.injOrb.visible = true;
            if (refs.injPhase === 1) {
              // Step 1: Untrusted input arrives toward hub (or hits perimeter if locked)
              const dest = refs.effectiveSafe ? injPerimeterPoint : injHubPos;
              refs.injOrb.position.lerpVectors(injIngressOrigin, dest, easeP);
              refs.injOrb.position.y += Math.sin(easeP * Math.PI) * 0.28;
              refs.injOrbMat.color.setHex(0xf59e0b);
              refs.injOrb.scale.setScalar(1.0 + Math.sin(pT * Math.PI) * 0.25);
              refs.injReboundRing.visible = false;
            } else if (refs.injPhase === 2) {
              if (refs.effectiveSafe) {
                // Locked down: orb rebounds sharply outward off green containment ring!
                injDeflectDest.set(n0[0] * 1.7, n0[1] + 1.15, n0[2] * 1.7);
                refs.injOrb.position.lerpVectors(injPerimeterPoint, injDeflectDest, easeP);
                refs.injOrbMat.color.setHex(0x22c55e);
                refs.injOrbMat.opacity = 1 - pT * 0.65;
                refs.injReboundRing.visible = true;
                const s = 0.72 + easeP * 0.9;
                refs.injReboundRing.scale.set(s, s, 1);
                refs.injReboundMat.opacity = (1 - pT) * 0.85;
              } else {
                // Unlocked: agent escalates from hub to privileged scope node
                refs.injOrb.position.lerpVectors(injHubPos, injTargetPos, easeP);
                refs.injOrb.position.y += Math.sin(easeP * Math.PI) * 0.3;
                refs.injOrbMat.color.setHex(0xdc2626);
                refs.injOrbMat.opacity = 1;
                refs.injOrb.scale.setScalar(1.15 + Math.sin(pT * Math.PI) * 0.3);
                refs.injReboundRing.visible = false;
              }
            } else if (refs.injPhase === 3) {
              if (refs.effectiveSafe) {
                refs.injOrb.visible = false;
                refs.injReboundRing.visible = true;
                const pulseS = 0.76 + Math.sin(elapsed * 5.0) * 0.06;
                refs.injReboundRing.scale.set(pulseS, pulseS, 1);
                refs.injReboundMat.opacity = 0.52;
              } else {
                // Unlocked: exfiltrates to External Webhook / Tier-0 target
                refs.injOrb.position.lerpVectors(injTargetPos, injEgressPos, easeP);
                refs.injOrb.position.y += Math.sin(easeP * Math.PI) * 0.34;
                refs.injOrbMat.color.setHex(0xef4444);
                refs.injOrbMat.opacity = 1;
                refs.injOrb.scale.setScalar(1.25 + Math.sin(elapsed * 12) * 0.14);
                refs.injReboundRing.visible = false;
              }
            }
          }
        }

        // Advance luminous multi-hop attack chain marker
        const cPts = refs.chainPoints;
        if (refs.chainPulse.visible && cPts.length >= 2) {
          const segCount = cPts.length - 1;
          const totalPhase = reduceMotion
            ? 0.5
            : ((elapsed * 0.45) % segCount + segCount) % segCount;
          const segIdx = Math.max(
            0,
            Math.min(segCount - 1, Math.floor(totalPhase))
          );
          const localT = totalPhase - segIdx;
          const pA = cPts[segIdx];
          const pB = cPts[segIdx + 1];
          if (pA && pB) {
            refs.chainPulse.position.lerpVectors(pA, pB, localT);
            refs.chainPulse.position.y += Math.sin(localT * Math.PI) * 0.18;
          }
        }
      }

      renderer.render(scene, camera);

      // Project 3D anchors to 2D pill HTML overlay refs & SVG CAD leader lines (zero React re-renders!)
      const fallbackPadX = width < 420 ? 54 : 62;
      const padTop = 36;
      const padBottom = 30;
      SAT_COORDS.forEach(([x, y, z], idx) => {
        const el = labelRefs.current[idx];
        if (!el) return;
        const focusVal = sceneRefs.current?.nodeFocus[idx]?.current ?? 0;
        const lift = Math.max(0, focusVal) * 0.16;

        // Anchor right on top of the satellite cap
        projVec.set(x, y + 0.14 + lift, z).project(camera);
        const ax = (projVec.x * 0.5 + 0.5) * width;
        const ay = (-projVec.y * 0.5 + 0.5) * height;

        // Elevated callout tag coordinate
        projVec.set(x, y + 0.58 + lift, z).project(camera);
        const rawPx = (projVec.x * 0.5 + 0.5) * width;
        const rawPy = (-projVec.y * 0.5 + 0.5) * height;
        const padX =
          el.offsetWidth > 0
            ? Math.min(el.offsetWidth / 2 + 10, width / 2 - 6)
            : fallbackPadX;
        const px = Math.max(padX, Math.min(width - padX, rawPx));
        const minTop = px + padX > width - 196 ? 64 : padTop;
        const py = Math.max(minTop, Math.min(height - padBottom, rawPy));
        el.style.transform = `translate(-50%, -100%) translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
        const zBoost = focusVal > 0.1 ? 30 : 0;
        el.style.zIndex = String(Math.round((1 - projVec.z) * 100) + zBoost);

        const lineEl = satLeaderRefs.current[idx];
        if (lineEl) {
          lineEl.setAttribute("x1", ax.toFixed(1));
          lineEl.setAttribute("y1", ay.toFixed(1));
          lineEl.setAttribute("x2", px.toFixed(1));
          lineEl.setAttribute("y2", py.toFixed(1));
        }
        const dotEl = satAnchorDotRefs.current[idx];
        if (dotEl) {
          dotEl.setAttribute("cx", ax.toFixed(1));
          dotEl.setAttribute("cy", ay.toFixed(1));
        }
      });

      const hEl = hubLabelRef.current;
      if (hEl) {
        projVec.set(0, hubGroup.position.y + 0.34, 0).project(camera);
        const hax = (projVec.x * 0.5 + 0.5) * width;
        const hay = (-projVec.y * 0.5 + 0.5) * height;

        projVec.set(0, hubGroup.position.y + 0.76, 0).project(camera);
        const rawHx = (projVec.x * 0.5 + 0.5) * width;
        const rawHy = (-projVec.y * 0.5 + 0.5) * height;
        const hPadX =
          hEl.offsetWidth > 0
            ? Math.min(hEl.offsetWidth / 2 + 10, width / 2 - 6)
            : 46;
        const hx = Math.max(hPadX, Math.min(width - hPadX, rawHx));
        const hy = Math.max(padTop, Math.min(height - padBottom, rawHy));
        hEl.style.transform = `translate(-50%, -100%) translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0)`;
        hEl.style.zIndex = String(Math.round((1 - projVec.z) * 100) + 5);

        if (hubLeaderRef.current) {
          hubLeaderRef.current.setAttribute("x1", hax.toFixed(1));
          hubLeaderRef.current.setAttribute("y1", hay.toFixed(1));
          hubLeaderRef.current.setAttribute("x2", hx.toFixed(1));
          hubLeaderRef.current.setAttribute("y2", hy.toFixed(1));
        }
        if (hubAnchorDotRef.current) {
          hubAnchorDotRef.current.setAttribute("cx", hax.toFixed(1));
          hubAnchorDotRef.current.setAttribute("cy", hay.toFixed(1));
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
      sceneRefs.current = null;
    };
  }, []);

  // Mouse & touch drag-to-orbit handlers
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
    orb.targetPhi = Math.max(0.52, Math.min(1.26, orb.targetPhi - dy * 0.007));
    orb.idleTimer = 0;
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    orbitRef.current.dragging = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  }

  function onDoubleClick() {
    const orb = orbitRef.current;
    orb.targetTheta = 0.26;
    orb.targetPhi = 0.96;
    orb.idleTimer = 0;
  }

  // Fallback architectural SVG if WebGL context is unavailable
  if (webglFailed) {
    return (
      <div className="flex h-[340px] min-h-[340px] w-full items-center justify-center rounded-xl border border-[var(--hairline)] bg-[var(--surface-recessed)] p-4 text-center font-mono text-xs text-[var(--ink-secondary)]">
        3D view unavailable ·{" "}
        {targets.filter((t) => t.exposed && !lockdownSimulated).length} of 4 exposed
      </div>
    );
  }

  const hasHighlight =
    Array.isArray(highlightedNodes) && highlightedNodes.length > 0;
  const highlightSet = new Set(hasHighlight ? highlightedNodes : []);

  return (
    <div
      data-xray={xrayMode ? "true" : "false"}
      className="floating-plinth glassbox-chamber-viewport relative h-[340px] min-h-[340px] w-full cursor-grab select-none active:cursor-grabbing"
      style={{ touchAction: "none" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
      role="img"
      aria-label="Interactive 3D access map linking the AI agent to four connected systems. Drag to rotate, double-click to reset view."
    >
      {/* Subtle radial-faded architectural drafting grid behind WebGL stage */}
      <div
        aria-hidden="true"
        className="arch-drafting-stage-grid pointer-events-none absolute inset-0 rounded-[17px]"
      />

      {/* WebGL Canvas Mount (rounded clip strictly on canvas, never clipping plinth shadow!) */}
      <div
        ref={containerRef}
        className="absolute inset-0 overflow-hidden rounded-[17px]"
      />

      {/* Architectural CAD Callout Leader Lines (Optical Blueprint Cyan in X-RAY mode) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[10] h-full w-full overflow-hidden rounded-[17px]"
      >
        <line
          ref={hubLeaderRef}
          stroke={xrayMode ? "var(--xray-accent)" : "var(--cad-leader-idle)"}
          strokeWidth={xrayMode ? 1.25 : 0.9}
          strokeDasharray={xrayMode ? "3 2" : "2 2"}
        />
        <circle
          ref={hubAnchorDotRef}
          r={xrayMode ? 2.4 : 1.8}
          fill={xrayMode ? "var(--xray-accent)" : "var(--cad-leader-idle)"}
        />
        {targets.map((t, idx) => (
          <g key={`leader-${t.short}-${idx}`}>
            <line
              ref={(el) => {
                satLeaderRefs.current[idx] = el;
              }}
              stroke={xrayMode ? "var(--xray-accent)" : "var(--cad-leader-idle)"}
              strokeWidth={xrayMode ? 1.25 : 0.9}
              strokeDasharray={xrayMode ? "3 2" : "2 2"}
            />
            <circle
              ref={(el) => {
                satAnchorDotRefs.current[idx] = el;
              }}
              r={xrayMode ? 2.3 : 1.8}
              fill={xrayMode ? "var(--xray-accent)" : "var(--cad-leader-idle)"}
            />
          </g>
        ))}
      </svg>

      {/* Projected Architectural Callout Tags (11px Geist Mono, 4px radius, WCAG AA) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[17px]">
        {/* Central AI Agent Hub Callout */}
        <div
          ref={hubLabelRef}
          className="arch-callout absolute top-0 left-0 max-w-[144px] truncate whitespace-nowrap font-bold uppercase will-change-transform sm:max-w-none"
          style={{
            backgroundColor: "var(--ink)",
            color: "var(--surface)",
            borderColor: xrayMode ? "var(--xray-accent)" : "var(--ink)",
          }}
        >
          {hubLabel || "AI AGENT"}
        </div>

        {/* 4 Satellite Node Callouts */}
        {targets.map((t, idx) => {
          const exposed = t.exposed && !lockdownSimulated;
          const isNodeActive = hasHighlight && highlightSet.has(idx);
          const isNodeDimmed = hasHighlight && !isNodeActive;
          const dotColor = exposed ? "var(--signal-red)" : "var(--signal-green)";
          return (
            <div
              key={`${t.short}-${idx}`}
              ref={(el) => {
                labelRefs.current[idx] = el;
              }}
              className="absolute top-0 left-0 will-change-transform"
            >
              <div
                className="arch-callout mechanical-spring flex max-w-[136px] items-center gap-1.5 whitespace-nowrap font-medium transition-all duration-[260ms] sm:max-w-none"
                style={{
                  backgroundColor: isNodeActive
                    ? "var(--ink)"
                    : "var(--surface)",
                  color: isNodeActive ? "var(--surface)" : "var(--ink)",
                  borderColor: isNodeActive
                    ? dotColor
                    : xrayMode
                      ? "var(--xray-border-active)"
                      : exposed
                        ? "var(--signal-red-border)"
                        : "var(--hairline-strong)",
                  opacity: isNodeDimmed ? 0.36 : 1,
                  transform: isNodeActive
                    ? "scale(1.06)"
                    : isNodeDimmed
                      ? "scale(0.96)"
                      : "scale(1)",
                  boxShadow: isNodeActive
                    ? `0 0 0 1px ${dotColor}, 0 6px 14px rgba(0, 0, 0, 0.2)`
                    : undefined,
                }}
              >
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-[1px]"
                  style={{ backgroundColor: dotColor }}
                />
                <span className="truncate">{t.short}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Architectural CAD + Crosshairs & Blueprint Coordinate Stamps */}
      <GlassboxViewportOverlay
        figureStamp="FIG 01 · TOPOLOGY"
        scaleStamp="CAD-VIEW // 1:1"
        xrayMode={xrayMode}
        offsetTopLeft={Boolean(discoverySource)}
        hideBottomRight={Boolean(injectionBanner)}
      />

      {/* Frosted-Glass Discovery Connector Pill (top-left, guaranteed clearance from X-RAY + Orbit cluster) */}
      {discoverySource && (
        <div className="frosted-control-pill pointer-events-none absolute top-2.5 left-2.5 z-[150] inline-flex max-w-[calc(100%-156px)] items-center gap-1.5 truncate backdrop-blur-md sm:max-w-[calc(100%-210px)]">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{
              backgroundColor:
                isCritical && !lockdownSimulated
                  ? "var(--signal-red)"
                  : "var(--signal-green)",
            }}
          />
          <span className="truncate">{discoverySource}</span>
        </div>
      )}

      {/* Sleek X-RAY CAD Wireframe Toggle + DRAG TO ORBIT Control Cluster */}
      <StageOrbitXRayControls
        xrayMode={xrayMode}
        onToggleXRay={toggleXrayMode}
        isDragging={isDragging}
        figureLabel="FIG 1 Access Topology"
      />

      {/* Prompt Injection Replay Telemetry Banner OR CAD X-RAY Readout OR Active Finding Pill */}
      {injectionBanner ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 z-[160] flex justify-center"
        >
          <div
            className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.04em] shadow-md backdrop-blur-md"
            style={
              injectionBanner.tone === "safe"
                ? {
                    backgroundColor: "#15803d",
                    borderColor: "rgba(187, 247, 208, 0.7)",
                    color: "#ffffff",
                    boxShadow: "0 0 18px rgba(22, 163, 74, 0.48)",
                  }
                : injectionBanner.tone === "danger"
                  ? {
                      backgroundColor: "#dc2626",
                      borderColor: "rgba(254, 202, 202, 0.7)",
                      color: "#ffffff",
                      boxShadow: "0 0 18px rgba(220, 38, 38, 0.48)",
                    }
                  : {
                      backgroundColor: "#b45309",
                      borderColor: "rgba(253, 230, 138, 0.7)",
                      color: "#ffffff",
                      boxShadow: "0 0 16px rgba(217, 119, 6, 0.42)",
                    }
            }
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                injectionBanner.tone === "safe"
                  ? "bg-[#bbf7d0]"
                  : "bg-white"
              }`}
            />
            <span className="truncate">{injectionBanner.text}</span>
          </div>
        </div>
      ) : xrayMode ? (
        <XRayTelemetryChip
          ttlText={ttlTelemetry || (lockdownSimulated ? "TTL 60m OIDC" : "TTL STATIC")}
          pathText={
            privilegePathTelemetry ||
            (lockdownSimulated
              ? "AUDIENCE-BOUND · 0 EXPOSED"
              : `${targets.filter((t) => t.exposed).length} PRIVILEGE PATHS OPEN`)
          }
          isSafe={!isCritical || lockdownSimulated}
        />
      ) : (
        hasHighlight &&
        activeFindingLabel && (
          <div className="frosted-control-pill pointer-events-none absolute bottom-2.5 left-2.5 z-[150] inline-flex max-w-[82%] items-center gap-1.5 truncate backdrop-blur-md">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{
                backgroundColor:
                  isCritical && !lockdownSimulated
                    ? "var(--signal-red)"
                    : "var(--signal-green)",
              }}
            />
            <span className="truncate">FOCUS · {activeFindingLabel}</span>
          </div>
        )
      )}
    </div>
  );
});
