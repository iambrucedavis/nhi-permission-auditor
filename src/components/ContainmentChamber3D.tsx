"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  LOCKDOWN_CHOREOGRAPHY_MS,
  easeMechanicalSpring,
  resolveChoreographyStartTime,
} from "@/lib/motion";

interface ContainmentChamber3DProps {
  isExposed: boolean; // true = open red/amber vault; false = interlocked green vault
  lens: "plain" | "engineer";
  /** Shared monotonic transition epoch synchronizing lockdown choreography across FIG 1/2/3 */
  transitionEpoch?: number;
  isDark: boolean;
}

interface SegmentRef {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  edgeMat: THREE.LineBasicMaterial;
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
  segments: SegmentRef[];
  extMats: THREE.MeshStandardMaterial[];
  extCapMats: THREE.MeshStandardMaterial[];
  extEdgeMats: THREE.LineBasicMaterial[];
  extAnchorMats: THREE.LineBasicMaterial[];
  beamMats: THREE.LineBasicMaterial[];
  pulseMeshes: THREE.Mesh[];
  pulseMats: THREE.MeshBasicMaterial[];
  openFactor: number;
  fromOpen: number;
  toOpen: number;
  choreoStart: number;
  choreoDuration: number;
  baseSealOpacity: number;
  targetExposed: boolean;
  isDark: boolean;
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
  snap = false,
  transitionEpoch?: number
) {
  const redHex = isDark ? 0xff453a : 0xd93829;
  const amberHex = isDark ? 0xff9f0a : 0xc97a16;
  const greenHex = isDark ? 0x32d74b : 0x247a4b;
  const ceramicHex = isDark ? 0x222227 : 0xffffff;
  const plinthHex = isDark ? 0x18181d : 0xf4f1eb;
  const edgeHex = isDark ? 0xe5e5ea : 0x18181b;
  const draftHex = isDark ? 0x3a3a44 : 0x9b998f;

  const nextGoal = isExposed ? 1 : 0;
  if (snap) {
    h.openFactor = nextGoal;
    h.fromOpen = nextGoal;
    h.toOpen = nextGoal;
    h.choreoStart = performance.now() - LOCKDOWN_CHOREOGRAPHY_MS;
    h.choreoDuration = LOCKDOWN_CHOREOGRAPHY_MS;
  } else if (Math.abs(h.toOpen - nextGoal) > 0.001) {
    h.fromOpen = h.openFactor;
    h.toOpen = nextGoal;
    h.choreoStart = resolveChoreographyStartTime(transitionEpoch);
    h.choreoDuration = LOCKDOWN_CHOREOGRAPHY_MS;
  }

  h.targetExposed = isExposed;
  h.isDark = isDark;

  h.floorGridMat.color.setHex(draftHex);
  h.floorGridMat.opacity = isDark ? 0.24 : 0.2;

  h.plinthMat.color.setHex(plinthHex);
  h.plinthMat.metalness = isDark ? 0.48 : 0.08;
  h.plinthMat.roughness = isDark ? 0.34 : 0.55;
  h.plinthEdgeMat.color.setHex(edgeHex);
  h.plinthEdgeMat.opacity = isDark ? 0.44 : 0.36;
  h.draftMat.color.setHex(draftHex);
  h.draftMat.opacity = isDark ? 0.44 : 0.4;

  const coreAccent = isExposed ? redHex : greenHex;
  h.coreMat.color.setHex(coreAccent);
  h.coreMat.emissive.setHex(coreAccent);
  h.coreMat.emissiveIntensity = isDark ? 0.46 : 0.16;
  h.coreEdgeMat.color.setHex(isDark ? coreAccent : edgeHex);
  h.gimbalMat.color.setHex(coreAccent);
  h.gimbalMat.opacity = isExposed ? 0.55 : 0.85;
  h.sealHaloMat.color.setHex(coreAccent);
  h.baseSealOpacity = isExposed ? 0.35 : 0.85;
  h.sealHaloMat.opacity = h.baseSealOpacity;

  h.segments.forEach((seg) => {
    const segColor = isExposed
      ? seg.ring === "outer"
        ? redHex
        : amberHex
      : greenHex;
    seg.bodyMat.color.setHex(isExposed ? ceramicHex : greenHex);
    seg.bodyMat.metalness = isDark ? 0.45 : 0.08;
    seg.bodyMat.roughness = isDark ? 0.32 : 0.44;
    seg.bodyMat.emissive.setHex(segColor);
    seg.bodyMat.emissiveIntensity = isExposed
      ? isDark
        ? 0.16
        : 0.04
      : isDark
        ? 0.24
        : 0.08;
    seg.edgeMat.color.setHex(segColor);
  });

  h.extMats.forEach((m, i) => {
    m.color.setHex(ceramicHex);
    m.metalness = isDark ? 0.36 : 0.06;
    m.roughness = isDark ? 0.38 : 0.42;
    const nodeColor = isExposed ? redHex : greenHex;
    h.extCapMats[i].color.setHex(nodeColor);
    h.extCapMats[i].emissive.setHex(nodeColor);
    h.extCapMats[i].emissiveIntensity = isExposed
      ? isDark
        ? 0.45
        : 0.18
      : isDark
        ? 0.28
        : 0.1;
    h.extEdgeMats[i].color.setHex(isExposed ? redHex : edgeHex);
    h.extEdgeMats[i].opacity = isExposed ? 0.95 : 0.65;
    h.extAnchorMats[i].color.setHex(edgeHex);
    h.extAnchorMats[i].opacity = isDark ? 0.3 : 0.24;
    h.beamMats[i].color.setHex(isExposed ? redHex : draftHex);
    h.beamMats[i].opacity = isExposed ? 0.88 : 0.24;
  });

  h.pulseMeshes.forEach((mesh, i) => {
    mesh.visible = isExposed;
    h.pulseMats[i].color.setHex(redHex);
  });
}

/**
 * Interactive Three.js 3D Dual-State Containment Chamber (FIG 3).
 * Outer concentric shield segments retract & rotate open when exposed,
 * then lock closed into a Signal Green vault along the exact mechanical spring curve
 * (cubic-bezier(0.22, 1, 0.36, 1)) synchronized with FIG 1 & FIG 2.
 */
export function ContainmentChamber3D({
  isExposed,
  lens,
  transitionEpoch,
  isDark,
}: ContainmentChamber3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelCoreRef = useRef<HTMLDivElement | null>(null);
  const labelShieldRef = useRef<HTMLDivElement | null>(null);
  const labelExtRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<ChamberHandles | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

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

  const latestPropsRef = useRef({ isExposed, transitionEpoch, isDark });
  useEffect(() => {
    latestPropsRef.current = { isExposed, transitionEpoch, isDark };
  }, [isExposed, transitionEpoch, isDark]);

  // Apply live theme and synchronized dual-state transitions cleanly without recreating WebGL
  useEffect(() => {
    const h = handlesRef.current;
    if (!h) return;
    syncChamberVisuals(h, isExposed, isDark, false, transitionEpoch);
  }, [isExposed, transitionEpoch, isDark]);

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

    // Two Concentric Segmented Shield Rings (4 inner + 4 outer arc segments)
    const innerGeo = createArcSegmentGeometry(0.95, 1.12, Math.PI * 0.39, 0.52);
    const innerEdgeGeo = new THREE.EdgesGeometry(innerGeo, 28);
    const outerGeo = createArcSegmentGeometry(1.16, 1.34, Math.PI * 0.44, 0.74);
    const outerEdgeGeo = new THREE.EdgesGeometry(outerGeo, 28);
    disposables.push(innerGeo, innerEdgeGeo, outerGeo, outerEdgeGeo);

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
      const iMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.44,
        metalness: 0.08,
      });
      ig.add(new THREE.Mesh(innerGeo, iMat));
      const ieMat = new THREE.LineBasicMaterial({ color: 0xc97a16 });
      ig.add(new THREE.LineSegments(innerEdgeGeo, ieMat));
      ig.rotation.y = baseAngle;
      innerRingGroup.add(ig);
      segments.push({
        group: ig,
        bodyMat: iMat,
        edgeMat: ieMat,
        ring: "inner",
        baseAngle,
      });
      disposables.push(iMat, ieMat);

      // Outer shield plate (offset 45° when locked down to interlock tightly)
      const og = new THREE.Group();
      const oMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.44,
        metalness: 0.08,
      });
      og.add(new THREE.Mesh(outerGeo, oMat));
      const oeMat = new THREE.LineBasicMaterial({ color: 0xd93829 });
      og.add(new THREE.LineSegments(outerEdgeGeo, oeMat));
      og.rotation.y = baseAngle + Math.PI / 4;
      outerRingGroup.add(og);
      segments.push({
        group: og,
        bodyMat: oMat,
        edgeMat: oeMat,
        ring: "outer",
        baseAngle: baseAngle + Math.PI / 4,
      });
      disposables.push(oMat, oeMat);
    }

    // 2 Grounded External Satellite Risk Nodes (matching FIG 1 cube + cap + floor anchor post)
    const extGeo = new THREE.BoxGeometry(0.56, 0.42, 0.56);
    const extEdgeGeo = new THREE.EdgesGeometry(extGeo);
    const extCapGeo = new THREE.BoxGeometry(0.38, 0.055, 0.38);
    const pulseGeo = new THREE.SphereGeometry(0.08, 12, 12);
    const extMats: THREE.MeshStandardMaterial[] = [];
    const extCapMats: THREE.MeshStandardMaterial[] = [];
    const extEdgeMats: THREE.LineBasicMaterial[] = [];
    const extAnchorMats: THREE.LineBasicMaterial[] = [];
    const beamMats: THREE.LineBasicMaterial[] = [];
    const pulseMeshes: THREE.Mesh[] = [];
    const pulseMats: THREE.MeshBasicMaterial[] = [];
    const extGroups: THREE.Group[] = [];
    disposables.push(extGeo, extEdgeGeo, extCapGeo, pulseGeo);

    EXT_NODES.forEach(([x, y, z]) => {
      const g = new THREE.Group();
      const eMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.42,
        metalness: 0.06,
      });
      g.add(new THREE.Mesh(extGeo, eMat));

      const eeMat = new THREE.LineBasicMaterial({
        color: 0xd93829,
        transparent: true,
        opacity: 0.9,
      });
      g.add(new THREE.LineSegments(extEdgeGeo, eeMat));

      const cMat = new THREE.MeshStandardMaterial({
        color: 0xd93829,
        emissive: 0xd93829,
        emissiveIntensity: 0.18,
        roughness: 0.28,
      });
      const cMesh = new THREE.Mesh(extCapGeo, cMat);
      cMesh.position.y = 0.24;
      g.add(cMesh);

      // Architectural floor anchor post matching FIG 1
      const aGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -0.21, 0),
        new THREE.Vector3(0, FLOOR_Y - y, 0),
      ]);
      const aMat = new THREE.LineBasicMaterial({
        color: 0x18181b,
        transparent: true,
        opacity: 0.24,
      });
      g.add(new THREE.Line(aGeo, aMat));

      g.position.set(x, y, z);
      scene.add(g);
      extGroups.push(g);
      extMats.push(eMat);
      extCapMats.push(cMat);
      extEdgeMats.push(eeMat);
      extAnchorMats.push(aMat);
      disposables.push(eMat, eeMat, cMat, aGeo, aMat);

      const bGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, y, 0),
        new THREE.Vector3(x, y, z),
      ]);
      const bMat = new THREE.LineBasicMaterial({
        color: 0xd93829,
        transparent: true,
        opacity: 0.85,
      });
      scene.add(new THREE.Line(bGeo, bMat));
      beamMats.push(bMat);
      disposables.push(bGeo, bMat);

      const pMat = new THREE.MeshBasicMaterial({ color: 0xd93829 });
      const pMesh = new THREE.Mesh(pulseGeo, pMat);
      scene.add(pMesh);
      pulseMeshes.push(pMesh);
      pulseMats.push(pMat);
      disposables.push(pMat);
    });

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
      segments,
      extMats,
      extCapMats,
      extEdgeMats,
      extAnchorMats,
      beamMats,
      pulseMeshes,
      pulseMats,
      openFactor: initOpen,
      fromOpen: initOpen,
      toOpen: initOpen,
      choreoStart: performance.now() - LOCKDOWN_CHOREOGRAPHY_MS,
      choreoDuration: LOCKDOWN_CHOREOGRAPHY_MS,
      baseSealOpacity: latestPropsRef.current.isExposed ? 0.35 : 0.85,
      targetExposed: latestPropsRef.current.isExposed,
      isDark: latestPropsRef.current.isDark,
    };
    handlesRef.current = handles;

    // Hydrate initial state via shared helper
    syncChamberVisuals(
      handles,
      latestPropsRef.current.isExposed,
      latestPropsRef.current.isDark,
      true
    );

    let width = Math.max(container.clientWidth, 240);
    let height = Math.max(container.clientHeight, 200);
    const updateSize = () => {
      width = Math.max(container.clientWidth, 1);
      height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      orbitRef.current.radius = width < 360 ? 9.8 : width < 440 ? 8.8 : 7.3;
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    const projVec = new THREE.Vector3();
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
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

      // Project 3 depth-sorted HTML pills (Core, Shield Ring, External Node) with measured clamping
      const items = [
        {
          el: labelCoreRef.current,
          pos: new THREE.Vector3(0, coreGroup.position.y + 0.85, 0),
        },
        {
          el: labelShieldRef.current,
          pos: new THREE.Vector3(
            -0.3,
            PLINTH_TOP_Y + 0.24,
            1.55 + openFactor * 0.35
          ),
        },
        {
          el: labelExtRef.current,
          pos: new THREE.Vector3(
            EXT_NODES[1][0],
            EXT_NODES[1][1] + 0.44,
            EXT_NODES[1][2]
          ),
        },
      ].map((entry) => {
        projVec.copy(entry.pos).project(camera);
        const halfW =
          entry.el && entry.el.offsetWidth > 0
            ? entry.el.offsetWidth / 2 + 8
            : 58;
        const clampedHalf = Math.min(halfW, width / 2 - 4);
        const clampedX = Math.max(
          clampedHalf,
          Math.min(width - clampedHalf, (projVec.x * 0.5 + 0.5) * width)
        );
        const minTopY = clampedX + clampedHalf > width - 126 ? 62 : 38;
        return {
          el: entry.el,
          halfW: clampedHalf,
          x: clampedX,
          y: Math.max(
            minTopY,
            Math.min(height - 12, (-projVec.y * 0.5 + 0.5) * height)
          ),
          z: projVec.z,
        };
      });

      // Vertical separation pass so pills never overlap at any viewport width
      items.sort((a, b) => a.y - b.y);
      const minDy = 30;
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i];
          const b = items[j];
          const minDx = a.halfW + b.halfW - 4;
          if (Math.abs(a.x - b.x) < minDx && b.y - a.y < minDy) {
            const shift = (minDy - (b.y - a.y)) / 2;
            const aMinTop = a.x + a.halfW > width - 126 ? 62 : 36;
            a.y = Math.max(aMinTop, a.y - shift);
            b.y = Math.min(height - 12, Math.max(a.y + minDy, b.y + shift));
          }
        }
      }

      items.forEach((it) => {
        if (!it.el) return;
        it.el.style.transform = `translate(-50%, -100%) translate3d(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px, 0)`;
        it.el.style.zIndex = String(Math.round((1 - it.z) * 100));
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
      <div className="floating-plinth flex h-[230px] w-full items-center justify-center bg-[var(--surface-birch)] p-4 text-center font-mono text-xs text-[var(--ink-secondary)]">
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
    : lens === "plain"
      ? "Exit Blocked"
      : "SEVERED";

  return (
    <div
      className="floating-plinth relative h-[236px] w-full cursor-grab bg-[var(--surface-birch)] select-none active:cursor-grabbing sm:h-[252px]"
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

      {/* Projected Depth-Sorted Architectural Callouts (11px Geist Mono, 4px radius) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          ref={labelCoreRef}
          className="arch-callout absolute top-0 left-0 whitespace-nowrap font-bold uppercase will-change-transform"
          style={{
            backgroundColor: "var(--ink)",
            color: "var(--surface)",
            borderColor: "var(--ink)",
          }}
        >
          {coreText}
        </div>

        <div
          ref={labelShieldRef}
          className="arch-callout absolute top-0 left-0 flex items-center gap-1.5 whitespace-nowrap font-medium will-change-transform"
          style={{
            backgroundColor: "var(--surface)",
            color: "var(--ink)",
            borderColor: isExposed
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
          <span>{shieldText}</span>
        </div>

        <div
          ref={labelExtRef}
          className="arch-callout absolute top-0 left-0 flex items-center gap-1.5 whitespace-nowrap font-medium will-change-transform"
          style={{
            backgroundColor: "var(--surface)",
            color: isExposed ? "var(--signal-red-text)" : "var(--signal-green)",
            borderColor: isExposed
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
          <span>{extText}</span>
        </div>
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
