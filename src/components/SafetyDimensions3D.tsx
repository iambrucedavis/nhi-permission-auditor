"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  LOCKDOWN_CHOREOGRAPHY_MS,
  easeMechanicalSpring,
  resolveChoreographyStartTime,
} from "@/lib/motion";

export interface SafetyDimensionItem {
  label: string;
  riskScore: number; // 0 (safe) to 100 (exposed)
}

interface SafetyDimensions3DProps {
  dimensions: [
    SafetyDimensionItem,
    SafetyDimensionItem,
    SafetyDimensionItem,
    SafetyDimensionItem,
  ];
  /** Shared monotonic transition epoch synchronizing lockdown choreography across FIG 1/2/3 */
  transitionEpoch?: number;
  lockdownSimulated: boolean;
  isDark: boolean;
}

interface PillarRefs {
  bodyMesh: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
  edgesLine: THREE.LineSegments;
  edgeMat: THREE.LineBasicMaterial;
  capMesh: THREE.Mesh;
  capMat: THREE.MeshStandardMaterial;
  cageMat: THREE.LineBasicMaterial;
  fromHeight: number;
  currentHeight: number;
  targetHeight: number;
  baseCapEmissive: number;
}

interface SceneHandles {
  plinthMat: THREE.MeshStandardMaterial;
  plinthEdgeMat: THREE.LineBasicMaterial;
  floorGridMat: THREE.LineBasicMaterial;
  gridMat: THREE.LineBasicMaterial;
  coreMat: THREE.MeshStandardMaterial;
  coreEdgeMat: THREE.LineBasicMaterial;
  coreAxisMat: THREE.LineBasicMaterial;
  haloMesh: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
  outerTrackMesh: THREE.Line;
  outerTrackMat: THREE.LineBasicMaterial;
  beamMat: THREE.LineBasicMaterial;
  pillars: PillarRefs[];
  choreoStart: number;
  choreoDuration: number;
  fromHaloScale: number;
  toHaloScale: number;
  effectiveSafe: boolean;
}

// Quadrant spacing tuned to match FIG 1 framing and avoid callout overlap
const PILLAR_COORDS: [number, number][] = [
  [-1.55, -1.2],
  [1.55, -1.2],
  [1.55, 1.2],
  [-1.55, 1.2],
];

const DEFAULT_THETA = 0.56;
const DEFAULT_PHI = 0.94;
const PLINTH_TOP_Y = 0.12;
const FLOOR_Y = -0.14;
const MAX_PILLAR_HEIGHT = 2.05;
const MIN_PILLAR_HEIGHT = 0.28;

function riskToSafetyPct(risk: number): number {
  return Math.max(0, Math.min(100, 100 - risk));
}

function getTone(
  risk: number,
  locked: boolean
): "safe" | "amber" | "exposed" {
  if (locked || risk < 35) return "safe";
  if (risk < 65) return "amber";
  return "exposed";
}

function syncSceneVisuals(
  h: SceneHandles,
  dimensions: SafetyDimensions3DProps["dimensions"],
  lockdownSimulated: boolean,
  isDark: boolean,
  snapHeights = false,
  transitionEpoch?: number
) {
  const redHex = isDark ? 0xff453a : 0xd93829;
  const amberHex = isDark ? 0xff9f0a : 0xc97a16;
  const greenHex = isDark ? 0x32d74b : 0x247a4b;
  const bodyHex = isDark ? 0x222227 : 0xffffff;
  const plinthHex = isDark ? 0x18181d : 0xf4f1eb;
  const edgeHex = isDark ? 0xe5e5ea : 0x18181b;
  const gridHex = isDark ? 0x3a3a44 : 0x9b998f;

  const allSafe =
    lockdownSimulated || dimensions.every((d) => d.riskScore < 35);

  h.plinthMat.color.setHex(plinthHex);
  h.plinthMat.metalness = isDark ? 0.45 : 0.08;
  h.plinthMat.roughness = isDark ? 0.34 : 0.55;
  h.plinthEdgeMat.color.setHex(edgeHex);
  h.plinthEdgeMat.opacity = isDark ? 0.42 : 0.34;
  h.floorGridMat.color.setHex(gridHex);
  h.floorGridMat.opacity = isDark ? 0.24 : 0.2;
  h.gridMat.color.setHex(gridHex);
  h.gridMat.opacity = isDark ? 0.34 : 0.3;

  const coreAccent = allSafe ? greenHex : redHex;
  h.coreMat.color.setHex(coreAccent);
  h.coreMat.emissive.setHex(coreAccent);
  h.coreMat.emissiveIntensity = isDark ? 0.45 : 0.16;
  h.coreEdgeMat.color.setHex(isDark ? coreAccent : edgeHex);
  h.coreAxisMat.color.setHex(coreAccent);
  h.coreAxisMat.opacity = allSafe ? 0.6 : 0.42;
  h.haloMat.color.setHex(coreAccent);
  h.haloMat.opacity = allSafe ? 0.85 : 0.58;
  h.outerTrackMat.color.setHex(coreAccent);
  h.outerTrackMat.opacity = isDark ? 0.36 : 0.28;

  h.beamMat.color.setHex(allSafe ? greenHex : isDark ? 0x71717a : 0x6e6e73);
  h.beamMat.opacity = allSafe ? 0.72 : 0.4;
  h.effectiveSafe = allSafe;

  const nextHaloScale = allSafe ? 0.78 : 1.04;
  let needsChoreo = Math.abs(h.toHaloScale - nextHaloScale) > 0.001;

  dimensions.forEach((dim, idx) => {
    const p = h.pillars[idx];
    if (!p) return;
    const safetyPct = lockdownSimulated ? 100 : riskToSafetyPct(dim.riskScore);
    const targetH =
      MIN_PILLAR_HEIGHT +
      (safetyPct / 100) * (MAX_PILLAR_HEIGHT - MIN_PILLAR_HEIGHT);

    if (Math.abs(p.targetHeight - targetH) > 0.001) {
      needsChoreo = true;
    }

    if (snapHeights) {
      p.fromHeight = targetH;
      p.currentHeight = targetH;
      p.targetHeight = targetH;
    } else {
      p.fromHeight = p.currentHeight;
      p.targetHeight = targetH;
    }

    const tone = getTone(dim.riskScore, lockdownSimulated);
    const toneHex =
      tone === "safe" ? greenHex : tone === "amber" ? amberHex : redHex;

    p.bodyMat.color.setHex(bodyHex);
    p.bodyMat.metalness = isDark ? 0.42 : 0.06;
    p.bodyMat.roughness = isDark ? 0.34 : 0.44;
    p.edgeMat.color.setHex(toneHex);
    p.edgeMat.opacity = tone === "safe" ? 0.85 : 0.95;
    p.capMat.color.setHex(toneHex);
    p.capMat.emissive.setHex(toneHex);
    p.baseCapEmissive = isDark ? 0.48 : 0.18;
    p.capMat.emissiveIntensity = p.baseCapEmissive;
    p.cageMat.color.setHex(tone === "safe" ? greenHex : edgeHex);
    p.cageMat.opacity = tone === "safe" ? 0.36 : 0.24;
  });

  if (snapHeights) {
    h.fromHaloScale = nextHaloScale;
    h.toHaloScale = nextHaloScale;
    h.haloMesh.scale.set(nextHaloScale, nextHaloScale, 1);
    h.choreoStart = performance.now() - LOCKDOWN_CHOREOGRAPHY_MS;
    h.choreoDuration = LOCKDOWN_CHOREOGRAPHY_MS;
  } else if (needsChoreo) {
    h.fromHaloScale = h.haloMesh.scale.x;
    h.toHaloScale = nextHaloScale;
    h.choreoStart = resolveChoreographyStartTime(transitionEpoch);
    h.choreoDuration = LOCKDOWN_CHOREOGRAPHY_MS;
  }
}

/**
 * Interactive Three.js 3D Architectural Containment Core
 * matching FIG 1 (AccessTopology3D) lighting, drafting grid, orbital halo,
 * drag-to-orbit camera, synchronized mechanical spring pillar choreography,
 * and depth-sorted Geist Mono callout tags.
 */
export function SafetyDimensions3D({
  dimensions,
  transitionEpoch,
  lockdownSimulated,
  isDark,
}: SafetyDimensions3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const handlesRef = useRef<SceneHandles | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const orbitRef = useRef({
    theta: DEFAULT_THETA,
    phi: DEFAULT_PHI,
    radius: 7.9,
    targetTheta: DEFAULT_THETA,
    targetPhi: DEFAULT_PHI,
    dragging: false,
    lastX: 0,
    lastY: 0,
    idleTimer: 0,
  });

  const latestPropsRef = useRef({
    dimensions,
    transitionEpoch,
    lockdownSimulated,
    isDark,
  });
  useEffect(() => {
    latestPropsRef.current = {
      dimensions,
      transitionEpoch,
      lockdownSimulated,
      isDark,
    };
  }, [dimensions, transitionEpoch, lockdownSimulated, isDark]);

  // Apply live theme, risk scores, and synchronized locked-down transitions without recreating WebGL
  useEffect(() => {
    const h = handlesRef.current;
    if (!h) return;
    syncSceneVisuals(
      h,
      dimensions,
      lockdownSimulated,
      isDark,
      false,
      transitionEpoch
    );
  }, [dimensions, transitionEpoch, lockdownSimulated, isDark]);

  // Initialize Three.js WebGL scene once on mount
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
    const camera = new THREE.PerspectiveCamera(34, 1.8, 0.1, 100);

    // Cohesive Nordic architectural studio lighting matching FIG 1
    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d3c8, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(5, 9, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const disposables: { dispose: () => void }[] = [];

    // Subtle surrounding architectural drafting floor grid (matches FIG 1 stage)
    const floorVerts: number[] = [];
    const floorExtent = 4.2;
    const floorStep = 0.84;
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

    // Brushed Architectural Plinth Base
    const plinthGeo = new THREE.BoxGeometry(4.55, 0.24, 3.85);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xf4f1eb,
      roughness: 0.55,
      metalness: 0.08,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = 0;
    scene.add(plinthMesh);

    const plinthEdgeGeo = new THREE.EdgesGeometry(plinthGeo);
    const plinthEdgeMat = new THREE.LineBasicMaterial({
      color: 0x18181b,
      transparent: true,
      opacity: 0.34,
    });
    plinthMesh.add(new THREE.LineSegments(plinthEdgeGeo, plinthEdgeMat));
    disposables.push(plinthGeo, plinthMat, plinthEdgeGeo, plinthEdgeMat);

    // Precision Drafting Grid engraved onto plinth top
    const gridVerts: number[] = [];
    const gxMax = 2.05;
    const gzMax = 1.7;
    const gStep = 0.68;
    for (let x = -gxMax; x <= gxMax + 0.01; x += gStep) {
      gridVerts.push(
        x,
        PLINTH_TOP_Y + 0.004,
        -gzMax,
        x,
        PLINTH_TOP_Y + 0.004,
        gzMax
      );
    }
    for (let z = -gzMax; z <= gzMax + 0.01; z += gStep * 0.85) {
      gridVerts.push(
        -gxMax,
        PLINTH_TOP_Y + 0.004,
        z,
        gxMax,
        PLINTH_TOP_Y + 0.004,
        z
      );
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(gridVerts, 3)
    );
    const gridMat = new THREE.LineBasicMaterial({
      color: 0x9b998f,
      transparent: true,
      opacity: 0.3,
    });
    scene.add(new THREE.LineSegments(gridGeo, gridMat));
    disposables.push(gridGeo, gridMat);

    // Precision Cross-Beams connecting the 4 pillars at base & target crown levels
    const beamVerts: number[] = [];
    const crownY = PLINTH_TOP_Y + MAX_PILLAR_HEIGHT;
    const connectPair = (i: number, j: number, y: number) => {
      beamVerts.push(
        PILLAR_COORDS[i][0],
        y,
        PILLAR_COORDS[i][1],
        PILLAR_COORDS[j][0],
        y,
        PILLAR_COORDS[j][1]
      );
    };
    [0, 1, 2, 3].forEach((i) => {
      const next = (i + 1) % 4;
      connectPair(i, next, PLINTH_TOP_Y + 0.02);
      connectPair(i, next, crownY);
    });
    // Diagonal X cross-beams on plinth floor
    connectPair(0, 2, PLINTH_TOP_Y + 0.02);
    connectPair(1, 3, PLINTH_TOP_Y + 0.02);

    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(beamVerts, 3)
    );
    const beamMat = new THREE.LineBasicMaterial({
      color: 0x6e6e73,
      transparent: true,
      opacity: 0.4,
    });
    scene.add(new THREE.LineSegments(beamGeo, beamMat));
    disposables.push(beamGeo, beamMat);

    // Central Floating Containment Core + Vertical Plumb Line
    const coreGroup = new THREE.Group();
    const coreGeo = new THREE.OctahedronGeometry(0.4, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xd93829,
      emissive: 0xd93829,
      emissiveIntensity: 0.16,
      roughness: 0.25,
      metalness: 0.3,
      transparent: true,
      opacity: 0.9,
    });
    coreGroup.add(new THREE.Mesh(coreGeo, coreMat));

    const coreEdgeGeo = new THREE.EdgesGeometry(coreGeo);
    const coreEdgeMat = new THREE.LineBasicMaterial({
      color: 0x18181b,
      transparent: true,
      opacity: 0.78,
    });
    coreGroup.add(new THREE.LineSegments(coreEdgeGeo, coreEdgeMat));
    coreGroup.position.set(0, PLINTH_TOP_Y + 1.08, 0);
    scene.add(coreGroup);

    const coreAxisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, PLINTH_TOP_Y + 0.02, 0),
      new THREE.Vector3(0, crownY, 0),
    ]);
    const coreAxisMat = new THREE.LineBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.42,
    });
    scene.add(new THREE.Line(coreAxisGeo, coreAxisMat));
    disposables.push(
      coreGeo,
      coreMat,
      coreEdgeGeo,
      coreEdgeMat,
      coreAxisGeo,
      coreAxisMat
    );

    // Concentric Orbital Perimeter Halo matching FIG 1 language
    const haloGeo = new THREE.TorusGeometry(0.95, 0.02, 12, 80);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.58,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.rotation.x = Math.PI / 2;
    haloMesh.position.y = PLINTH_TOP_Y + 1.08;
    scene.add(haloMesh);

    const outerPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      outerPts.push(new THREE.Vector3(Math.cos(a) * 1.18, 0, Math.sin(a) * 1.18));
    }
    const outerTrackGeo = new THREE.BufferGeometry().setFromPoints(outerPts);
    const outerTrackMat = new THREE.LineBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.28,
    });
    const outerTrackMesh = new THREE.Line(outerTrackGeo, outerTrackMat);
    outerTrackMesh.rotation.z = 0.14;
    outerTrackMesh.position.y = PLINTH_TOP_Y + 1.08;
    scene.add(outerTrackMesh);
    disposables.push(haloGeo, haloMat, outerTrackGeo, outerTrackMat);

    // 4 Symmetrical 3D Containment Pillars with Wireframe Full-Height Target Cages
    const unitBoxGeo = new THREE.BoxGeometry(0.76, 1, 0.76);
    const unitEdgesGeo = new THREE.EdgesGeometry(unitBoxGeo);
    const capGeo = new THREE.BoxGeometry(0.62, 0.08, 0.62);
    const cageBoxGeo = new THREE.BoxGeometry(0.84, MAX_PILLAR_HEIGHT, 0.84);
    const cageGeo = new THREE.EdgesGeometry(cageBoxGeo);
    cageBoxGeo.dispose();
    disposables.push(unitBoxGeo, unitEdgesGeo, capGeo, cageGeo);

    const pillars: PillarRefs[] = PILLAR_COORDS.map(([x, z]) => {
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.44,
        metalness: 0.06,
      });
      const bodyMesh = new THREE.Mesh(unitBoxGeo, bodyMat);
      bodyMesh.position.set(x, PLINTH_TOP_Y + 0.5, z);
      scene.add(bodyMesh);

      const edgeMat = new THREE.LineBasicMaterial({
        color: 0xd93829,
        transparent: true,
        opacity: 0.9,
      });
      const edgesLine = new THREE.LineSegments(unitEdgesGeo, edgeMat);
      bodyMesh.add(edgesLine);

      const capMat = new THREE.MeshStandardMaterial({
        color: 0xd93829,
        emissive: 0xd93829,
        emissiveIntensity: 0.18,
        roughness: 0.28,
        metalness: 0.15,
      });
      const capMesh = new THREE.Mesh(capGeo, capMat);
      capMesh.position.set(x, PLINTH_TOP_Y + 1.04, z);
      scene.add(capMesh);

      const cageMat = new THREE.LineBasicMaterial({
        color: 0x18181b,
        transparent: true,
        opacity: 0.24,
      });
      const cageLines = new THREE.LineSegments(cageGeo, cageMat);
      cageLines.position.set(x, PLINTH_TOP_Y + MAX_PILLAR_HEIGHT / 2, z);
      scene.add(cageLines);

      disposables.push(bodyMat, edgeMat, capMat, cageMat);

      return {
        bodyMesh,
        bodyMat,
        edgesLine,
        edgeMat,
        capMesh,
        capMat,
        cageMat,
        fromHeight: 0.5,
        currentHeight: 0.5,
        targetHeight: 0.5,
        baseCapEmissive: 0.18,
      };
    });

    const handles: SceneHandles = {
      plinthMat,
      plinthEdgeMat,
      floorGridMat,
      gridMat,
      coreMat,
      coreEdgeMat,
      coreAxisMat,
      haloMesh,
      haloMat,
      outerTrackMesh,
      outerTrackMat,
      beamMat,
      pillars,
      choreoStart: performance.now() - LOCKDOWN_CHOREOGRAPHY_MS,
      choreoDuration: LOCKDOWN_CHOREOGRAPHY_MS,
      fromHaloScale: 1.04,
      toHaloScale: 1.04,
      effectiveSafe: false,
    };
    handlesRef.current = handles;

    // Hydrate initial colors & heights via shared helper
    {
      const { dimensions: d0, lockdownSimulated: l0, isDark: dark0 } =
        latestPropsRef.current;
      syncSceneVisuals(handles, d0, l0, dark0, true);
    }

    // ResizeObserver for crisp responsive sizing across desktop, tablet, and mobile
    let width = Math.max(container.clientWidth, 240);
    let height = Math.max(container.clientHeight, 240);
    const updateSize = () => {
      width = Math.max(container.clientWidth, 1);
      height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      orbitRef.current.radius = width < 420 ? 10.2 : width < 640 ? 8.8 : 7.7;
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    const projVec = new THREE.Vector3();
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const projected: { idx: number; x: number; y: number; z: number }[] = [];

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      const orb = orbitRef.current;

      if (!reduceMotion) {
        elapsed += dt;
        if (!orb.dragging) {
          orb.idleTimer += dt;
          if (orb.idleTimer > 2.0) {
            orb.targetTheta += dt * 0.085;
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
      camera.lookAt(0, 0.94, 0);

      // Gentle core poise + perimeter halo rotation
      if (!reduceMotion) {
        coreGroup.position.y = PLINTH_TOP_Y + 1.08 + Math.sin(elapsed * 1.4) * 0.04;
        coreGroup.rotation.y = elapsed * 0.3;
        coreGroup.rotation.x = 0.08;
        outerTrackMesh.rotation.y = -elapsed * 0.32;
      } else {
        coreGroup.position.y = PLINTH_TOP_Y + 1.08;
        coreGroup.rotation.y = 0;
      }

      // Synchronized mechanical spring curve (cubic-bezier(0.22, 1, 0.36, 1))
      // driving full-height pillar extension and halo contraction in lockstep with FIG 1 & FIG 3
      const h = handlesRef.current;
      const rawT = h
        ? reduceMotion
          ? 1
          : Math.min(1, Math.max(0, (now - h.choreoStart) / h.choreoDuration))
        : 1;
      const easedT = reduceMotion ? 1 : easeMechanicalSpring(rawT);

      if (h) {
        const curHalo = h.fromHaloScale + (h.toHaloScale - h.fromHaloScale) * easedT;
        haloMesh.scale.set(curHalo, curHalo, 1);
      }

      // Brief tactile cap glow pulse as pillars seat at crown height
      const lockPulse =
        h?.effectiveSafe && !reduceMotion && rawT > 0 && rawT < 1
          ? Math.sin(rawT * Math.PI) * 0.22
          : 0;

      pillars.forEach((p, idx) => {
        p.currentHeight =
          p.fromHeight + (p.targetHeight - p.fromHeight) * easedT;
        const [x, z] = PILLAR_COORDS[idx];
        const heightVal = p.currentHeight;
        p.bodyMesh.scale.y = heightVal;
        p.bodyMesh.position.set(x, PLINTH_TOP_Y + heightVal / 2, z);
        p.capMesh.position.set(x, PLINTH_TOP_Y + heightVal + 0.045, z);
        p.capMat.emissiveIntensity = p.baseCapEmissive + lockPulse;
      });

      renderer.render(scene, camera);

      // Project pillar top anchors to 2D pills with depth sorting & overlap separation
      projected.length = 0;
      pillars.forEach((p, idx) => {
        const [x, z] = PILLAR_COORDS[idx];
        projVec
          .set(x, PLINTH_TOP_Y + Math.max(p.currentHeight, 0.85) + 0.36, z)
          .project(camera);
        projected.push({
          idx,
          x: (projVec.x * 0.5 + 0.5) * width,
          y: (-projVec.y * 0.5 + 0.5) * height,
          z: projVec.z,
        });
      });

      // Keep labels strictly inside container edges using measured widths & clear top-right orbit pill
      const fallbackHalf = width < 420 ? 78 : 74;
      const halfWidths = new Map<number, number>();
      projected.forEach((pt) => {
        const el = labelRefs.current[pt.idx];
        const halfW = el && el.offsetWidth > 0 ? el.offsetWidth / 2 + 8 : fallbackHalf;
        const clampedHalf = Math.min(halfW, width / 2 - 4);
        halfWidths.set(pt.idx, clampedHalf);
        pt.x = Math.max(clampedHalf, Math.min(width - clampedHalf, pt.x));
        const underOrbitPill = pt.x + clampedHalf > width - 126;
        const minTopY = underOrbitPill ? 64 : 40;
        pt.y = Math.max(minTopY, Math.min(height - 14, pt.y));
      });

      // Monotonic downward push-apart pass so pills never overlap at any orbit angle
      projected.sort((a, b) => a.y - b.y);
      const minDy = 26;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        const aHalf = halfWidths.get(a.idx) ?? fallbackHalf;
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const bHalf = halfWidths.get(b.idx) ?? fallbackHalf;
          if (Math.abs(a.x - b.x) < aHalf + bHalf && b.y - a.y < minDy) {
            b.y = Math.min(height - 10, a.y + minDy);
          }
        }
      }

      projected.forEach((pt) => {
        const el = labelRefs.current[pt.idx];
        if (!el) return;
        el.style.transform = `translate(-50%, -100%) translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0)`;
        el.style.zIndex = String(Math.round((1 - pt.z) * 100));
      });
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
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
    orb.targetPhi = Math.max(0.55, Math.min(1.24, orb.targetPhi - dy * 0.007));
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
      <div className="floating-plinth flex h-[280px] w-full items-center justify-center bg-[var(--surface-birch)] p-4 text-center font-mono text-xs text-[var(--ink-secondary)]">
        3D view unavailable · Review safety dimension bars below
      </div>
    );
  }

  return (
    <div
      className="floating-plinth relative h-[290px] w-full cursor-grab bg-[var(--surface-birch)] select-none active:cursor-grabbing sm:h-[310px]"
      style={{ touchAction: "none" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
      role="img"
      aria-label="Interactive 3D containment pillars for the four safety dimensions. Drag to rotate, double-click to reset view."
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

      {/* Projected Depth-Sorted Architectural Callouts (11px Geist Mono, 4px radius) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {dimensions.map((dim, idx) => {
          const tone = getTone(dim.riskScore, lockdownSimulated);
          const badgeText =
            tone === "safe"
              ? "LOCKED"
              : tone === "amber"
                ? "PARTIAL"
                : "EXPOSED";
          const dotColor =
            tone === "safe"
              ? "var(--signal-green)"
              : tone === "amber"
                ? "var(--signal-amber)"
                : "var(--signal-red)";
          const statusTextColor =
            tone === "safe"
              ? "var(--signal-green)"
              : tone === "amber"
                ? "var(--signal-amber-text)"
                : "var(--signal-red-text)";

          return (
            <div
              key={`${dim.label}-${idx}`}
              ref={(el) => {
                labelRefs.current[idx] = el;
              }}
              className="arch-callout absolute top-0 left-0 flex items-center gap-1.5 whitespace-nowrap font-medium will-change-transform"
              style={{
                backgroundColor: "var(--surface)",
                color: "var(--ink)",
                borderColor:
                  tone === "exposed"
                    ? "var(--signal-red-border)"
                    : tone === "amber"
                      ? "var(--signal-amber-border)"
                      : "var(--hairline-strong)",
              }}
            >
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-[1px]"
                style={{ backgroundColor: dotColor }}
              />
              <span>{dim.label}</span>
              <span
                className="text-[10px] font-bold"
                style={{ color: statusTextColor }}
              >
                {badgeText}
              </span>
            </div>
          );
        })}
      </div>

      {/* Frosted-Glass Corner Overlay Control (backdrop-blur-md + WCAG AA contrast) */}
      <div
        data-active={isDragging ? "true" : "false"}
        className="frosted-control-pill pointer-events-none absolute top-2.5 right-2.5 z-[150] inline-flex items-center gap-1.5 backdrop-blur-md"
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full"
          style={{
            backgroundColor: isDragging
              ? "var(--signal-green)"
              : "var(--ink-secondary)",
          }}
        />
        <span>DRAG TO ORBIT</span>
      </div>
    </div>
  );
}
