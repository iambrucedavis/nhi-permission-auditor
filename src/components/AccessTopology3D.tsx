"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { TopologyTarget } from "./AssemblyFigures";

interface AccessTopology3DProps {
  targets: [TopologyTarget, TopologyTarget, TopologyTarget, TopologyTarget];
  attackChain?: number[]; // Ordered node indices showing toxic multi-hop path
  isCritical: boolean;
  lockdownSimulated: boolean;
  isDark: boolean;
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
  satMats: THREE.MeshStandardMaterial[];
  satCapMats: THREE.MeshStandardMaterial[];
  satEdgeMats: THREE.LineBasicMaterial[];
  anchorMats: THREE.LineBasicMaterial[];
  beamMats: THREE.LineBasicMaterial[];
  packetMeshes: THREE.Mesh[];
  packetMats: THREE.MeshBasicMaterial[];
  packetStates: { targetIdx: number; phase: number; speed: number; exposed: boolean }[];
  chainLine: THREE.Line;
  chainMat: THREE.LineBasicMaterial;
  chainPulse: THREE.Mesh;
  chainPulseMat: THREE.MeshBasicMaterial;
  chainPoints: THREE.Vector3[];
  baseHubColor: number;
  effectiveSafe: boolean;
  isDark: boolean;
}

const SAT_COORDS: [number, number, number][] = [
  [-2.15, 0.15, -1.55],
  [2.15, 0.15, -1.55],
  [-2.15, 0.15, 1.55],
  [2.15, 0.15, 1.55],
];

const FLOOR_Y = -0.82;

export function AccessTopology3D({
  targets,
  attackChain,
  isCritical,
  lockdownSimulated,
  isDark,
}: AccessTopology3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hubLabelRef = useRef<HTMLDivElement | null>(null);
  const sceneRefs = useRef<DynamicSceneRefs | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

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
    isCritical,
    lockdownSimulated,
    isDark,
  });
  useEffect(() => {
    latestPropsRef.current = {
      targets,
      attackChain,
      isCritical,
      lockdownSimulated,
      isDark,
    };
  }, [targets, attackChain, isCritical, lockdownSimulated, isDark]);

  // Helper to apply live color/state changes without recreating the WebGL context
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    const effectiveCrit = isCritical && !lockdownSimulated;
    const redHex = isDark ? 0xff453a : 0xd93829;
    const greenHex = isDark ? 0x32d74b : 0x247a4b;
    const accentHex = effectiveCrit ? redHex : greenHex;
    const hubBodyHex = isDark ? 0x26262c : 0x1a1a1d;
    const satBodyHex = isDark ? 0x222227 : 0xffffff;
    const edgeHex = isDark ? 0xe5e5ea : 0x18181b;
    const gridHex = isDark ? 0x3a3a44 : 0x9b998f;

    refs.hubMat.color.setHex(hubBodyHex);
    refs.hubCapMat.color.setHex(accentHex);
    refs.hubCapMat.emissive.setHex(accentHex);
    refs.hubCapMat.emissiveIntensity = isDark ? 0.42 : 0.16;
    refs.hubEdgeMat.color.setHex(edgeHex);
    refs.ringMat.color.setHex(accentHex);
    refs.ringMat.opacity = effectiveCrit ? 0.58 : 0.85;
    refs.outerRingMat.color.setHex(accentHex);
    refs.outerRingMat.opacity = isDark ? 0.35 : 0.28;
    refs.gridMat.color.setHex(gridHex);
    refs.gridMat.opacity = isDark ? 0.32 : 0.28;

    refs.baseHubColor = accentHex;
    refs.effectiveSafe = !effectiveCrit;
    refs.isDark = isDark;

    targets.forEach((t, idx) => {
      const exposed = t.exposed && !lockdownSimulated;
      const nodeColor = exposed ? redHex : greenHex;
      refs.satMats[idx].color.setHex(satBodyHex);
      refs.satCapMats[idx].color.setHex(nodeColor);
      refs.satCapMats[idx].emissive.setHex(nodeColor);
      refs.satCapMats[idx].emissiveIntensity = isDark ? 0.38 : 0.14;
      refs.satEdgeMats[idx].color.setHex(exposed ? nodeColor : edgeHex);
      refs.satEdgeMats[idx].opacity = exposed ? 0.95 : 0.65;
      refs.anchorMats[idx].color.setHex(edgeHex);
      refs.beamMats[idx].color.setHex(nodeColor);
      refs.beamMats[idx].opacity = exposed ? 0.92 : 0.45;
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
  }, [targets, attackChain, isCritical, lockdownSimulated, isDark]);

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
      opacity: 0.28,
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
    const ringGeo = new THREE.TorusGeometry(1.75, 0.024, 14, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.55,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.24;
    scene.add(ringMesh);

    // Secondary tilted dashed-style wireframe orbital track
    const outerCirclePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      outerCirclePts.push(new THREE.Vector3(Math.cos(a) * 2.02, 0, Math.sin(a) * 2.02));
    }
    const outerGeo = new THREE.BufferGeometry().setFromPoints(outerCirclePts);
    const outerRingMat = new THREE.LineBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.28,
    });
    const outerRingMesh = new THREE.Line(outerGeo, outerRingMat);
    outerRingMesh.rotation.z = 0.14;
    outerRingMesh.position.y = 0.24;
    scene.add(outerRingMesh);
    disposables.push(ringGeo, ringMat, outerGeo, outerRingMat);

    // 4 Elevated Satellite System Cubes
    const satGeo = new THREE.BoxGeometry(0.84, 0.54, 0.84);
    const satEdgesGeo = new THREE.EdgesGeometry(satGeo);
    const satCapGeo = new THREE.BoxGeometry(0.56, 0.06, 0.56);
    const satMats: THREE.MeshStandardMaterial[] = [];
    const satCapMats: THREE.MeshStandardMaterial[] = [];
    const satEdgeMats: THREE.LineBasicMaterial[] = [];
    const anchorMats: THREE.LineBasicMaterial[] = [];
    const beamMats: THREE.LineBasicMaterial[] = [];
    const satGroups: THREE.Group[] = [];
    disposables.push(satGeo, satEdgesGeo, satCapGeo);

    SAT_COORDS.forEach(([x, y, z]) => {
      const g = new THREE.Group();
      const sMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.42,
        metalness: 0.06,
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
      });
      const cMesh = new THREE.Mesh(satCapGeo, cMat);
      cMesh.position.y = 0.3;
      g.add(cMesh);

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
      disposables.push(sMat, eMat, cMat, aGeo, aMat);

      g.position.set(x, y, z);
      scene.add(g);
      satGroups.push(g);
      satMats.push(sMat);
      satCapMats.push(cMat);
      satEdgeMats.push(eMat);
      anchorMats.push(aMat);

      // Connector beam from hub center to satellite center
      const bGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.3, 0),
        new THREE.Vector3(x, y, z),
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
    });

    // Animated 3D Data Packets (2 per satellite beam)
    const packetGeo = new THREE.SphereGeometry(0.085, 14, 14);
    const packetMeshes: THREE.Mesh[] = [];
    const packetMats: THREE.MeshBasicMaterial[] = [];
    const packetStates: DynamicSceneRefs["packetStates"] = [];
    disposables.push(packetGeo);

    SAT_COORDS.forEach((_, targetIdx) => {
      for (let j = 0; j < 2; j++) {
        const pMat = new THREE.MeshBasicMaterial({ color: 0xd93829 });
        const pMesh = new THREE.Mesh(packetGeo, pMat);
        scene.add(pMesh);
        packetMeshes.push(pMesh);
        packetMats.push(pMat);
        packetStates.push({
          targetIdx,
          phase: j * 0.5 + targetIdx * 0.17,
          speed: 0.42 + (targetIdx % 2) * 0.08,
          exposed: true,
        });
        disposables.push(pMat);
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
    const chainPulseMat = new THREE.MeshBasicMaterial({ color: 0xb92b1e });
    const chainPulse = new THREE.Mesh(chainPulseGeo, chainPulseMat);
    chainPulse.visible = false;
    scene.add(chainPulse);
    disposables.push(chainMat, chainPulseGeo, chainPulseMat);

    sceneRefs.current = {
      hubMat,
      hubCapMat,
      hubEdgeMat,
      ringMesh,
      ringMat,
      outerRingMesh,
      outerRingMat,
      gridMat,
      satMats,
      satCapMats,
      satEdgeMats,
      anchorMats,
      beamMats,
      packetMeshes,
      packetMats,
      packetStates,
      chainLine,
      chainMat,
      chainPulse,
      chainPulseMat,
      chainPoints: [],
      baseHubColor: 0xd93829,
      effectiveSafe: false,
      isDark: false,
    };

    // Apply initial props immediately
    {
      const { targets: t0, isCritical: c0, lockdownSimulated: l0, isDark: d0 } =
        latestPropsRef.current;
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
      ringMat.opacity = effectiveCrit ? 0.58 : 0.85;
      outerRingMat.color.setHex(accentHex);
      gridMat.color.setHex(gridHex);
      gridMat.opacity = d0 ? 0.32 : 0.28;
      if (sceneRefs.current) sceneRefs.current.effectiveSafe = !effectiveCrit;

      t0.forEach((t, idx) => {
        const exposed = t.exposed && !l0;
        const nodeColor = exposed ? redHex : greenHex;
        satMats[idx].color.setHex(satBodyHex);
        satCapMats[idx].color.setHex(nodeColor);
        satCapMats[idx].emissive.setHex(nodeColor);
        satCapMats[idx].emissiveIntensity = d0 ? 0.38 : 0.14;
        satEdgeMats[idx].color.setHex(exposed ? nodeColor : edgeHex);
        beamMats[idx].color.setHex(nodeColor);
        beamMats[idx].opacity = exposed ? 0.92 : 0.45;
      });
      packetStates.forEach((ps, pIdx) => {
        const exposed = t0[ps.targetIdx]?.exposed && !l0;
        ps.exposed = exposed;
        packetMeshes[pIdx].visible = exposed;
        packetMats[pIdx].color.setHex(redHex);
      });

      const initChain = latestPropsRef.current.attackChain;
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

    // ResizeObserver for crisp responsive sizing
    let width = Math.max(container.clientWidth, 240);
    let height = Math.max(container.clientHeight, 240);
    const updateSize = () => {
      width = Math.max(container.clientWidth, 1);
      height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    // Reusable vector for projecting 3D positions into 2D pill coordinates
    const projVec = new THREE.Vector3();
    const hubStart = new THREE.Vector3(0, 0.3, 0);
    const satEnd = new THREE.Vector3();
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
          if (orb.idleTimer > 1.4) {
            orb.targetTheta += dt * 0.16;
          }
        }
      }

      // Smooth orbit damping
      orb.theta += (orb.targetTheta - orb.theta) * 0.1;
      orb.phi += (orb.targetPhi - orb.phi) * 0.1;

      const responsiveRadius = width < 420 ? orb.radius * 1.18 : orb.radius;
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
      } else {
        hubGroup.position.y = 0.32;
        hubGroup.rotation.y = 0;
      }

      // Smoothly pull perimeter ring inward when locked down
      const targetRingScale = sceneRefs.current?.effectiveSafe ? 0.72 : 1.0;
      ringMesh.scale.x += (targetRingScale - ringMesh.scale.x) * 0.08;
      ringMesh.scale.y += (targetRingScale - ringMesh.scale.y) * 0.08;

      // Animate 3D data packets along exposed beams
      if (sceneRefs.current) {
        const { packetStates: pStates, packetMeshes: pMeshes } = sceneRefs.current;
        for (let i = 0; i < pStates.length; i++) {
          const ps = pStates[i];
          const mesh = pMeshes[i];
          if (!ps.exposed) continue;
          if (!reduceMotion) {
            ps.phase = ((ps.phase + dt * ps.speed) % 1 + 1) % 1;
          }
          const [sx, sy, sz] = SAT_COORDS[ps.targetIdx];
          satEnd.set(sx, sy, sz);
          mesh.position.lerpVectors(hubStart, satEnd, ps.phase);
          mesh.position.y += Math.sin(ps.phase * Math.PI) * 0.14;
        }

        // Advance luminous multi-hop attack chain marker
        const cPts = sceneRefs.current.chainPoints;
        if (sceneRefs.current.chainPulse.visible && cPts.length >= 2) {
          const segCount = cPts.length - 1;
          const totalPhase = reduceMotion
            ? 0.5
            : ((elapsed * 0.45) % segCount + segCount) % segCount;
          const segIdx = Math.max(0, Math.min(segCount - 1, Math.floor(totalPhase)));
          const localT = totalPhase - segIdx;
          const pA = cPts[segIdx];
          const pB = cPts[segIdx + 1];
          if (pA && pB) {
            sceneRefs.current.chainPulse.position.lerpVectors(pA, pB, localT);
            sceneRefs.current.chainPulse.position.y += Math.sin(localT * Math.PI) * 0.18;
          }
        }
      }

      renderer.render(scene, camera);

      // Project 3D anchors to 2D pill HTML overlay refs (zero React re-renders!)
      // Clamp within container bounds using measured widths so pills never clip
      const fallbackPadX = width < 420 ? 54 : 62;
      const padTop = 34;
      const padBottom = 10;
      SAT_COORDS.forEach(([x, y, z], idx) => {
        const el = labelRefs.current[idx];
        if (!el) return;
        projVec.set(x, y + 0.54, z).project(camera);
        const rawPx = (projVec.x * 0.5 + 0.5) * width;
        const rawPy = (-projVec.y * 0.5 + 0.5) * height;
        const padX =
          el.offsetWidth > 0
            ? Math.min(el.offsetWidth / 2 + 8, width / 2 - 4)
            : fallbackPadX;
        const px = Math.max(padX, Math.min(width - padX, rawPx));
        const py = Math.max(padTop, Math.min(height - padBottom, rawPy));
        el.style.transform = `translate(-50%, -100%) translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
        el.style.zIndex = String(Math.round((1 - projVec.z) * 100));
      });

      const hEl = hubLabelRef.current;
      if (hEl) {
        projVec.set(0, hubGroup.position.y + 0.72, 0).project(camera);
        const rawHx = (projVec.x * 0.5 + 0.5) * width;
        const rawHy = (-projVec.y * 0.5 + 0.5) * height;
        const hPadX =
          hEl.offsetWidth > 0
            ? Math.min(hEl.offsetWidth / 2 + 8, width / 2 - 4)
            : 46;
        const hx = Math.max(hPadX, Math.min(width - hPadX, rawHx));
        const hy = Math.max(padTop, Math.min(height - padBottom, rawHy));
        hEl.style.transform = `translate(-50%, -100%) translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0)`;
        hEl.style.zIndex = String(Math.round((1 - projVec.z) * 100) + 5);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      disposables.forEach((d) => d.dispose());
      chainLine.geometry.dispose();
      renderer.dispose();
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
      <div className="flex h-[260px] w-full items-center justify-center rounded-xl border border-[var(--hairline)] bg-[var(--surface-recessed)] p-4 text-center font-mono text-xs text-[var(--ink-secondary)]">
        3D view unavailable · {targets.filter((t) => t.exposed && !lockdownSimulated).length} of 4 exposed
      </div>
    );
  }

  return (
    <div
      className="floating-plinth relative h-[300px] w-full cursor-grab select-none active:cursor-grabbing"
      style={{ touchAction: "none" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
      role="img"
      aria-label="Interactive 3D access map linking the AI agent to four connected systems. Drag to rotate, double-click to reset view."
    >
      {/* WebGL Canvas Mount (rounded clip strictly on canvas, never clipping plinth shadow!) */}
      <div
        ref={containerRef}
        className="absolute inset-0 overflow-hidden rounded-[17px]"
      />

      {/* Projected Architectural Callout Tags (11px Geist Mono, 4px radius, WCAG AA) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Central AI Agent Hub Callout */}
        <div
          ref={hubLabelRef}
          className="arch-callout absolute top-0 left-0 whitespace-nowrap font-bold uppercase will-change-transform"
          style={{
            backgroundColor: "var(--ink)",
            color: "var(--surface)",
            borderColor: "var(--ink)",
          }}
        >
          AI AGENT
        </div>

        {/* 4 Satellite Node Callouts */}
        {targets.map((t, idx) => {
          const exposed = t.exposed && !lockdownSimulated;
          const dotColor = exposed ? "var(--signal-red)" : "var(--signal-green)";
          return (
            <div
              key={`${t.short}-${idx}`}
              ref={(el) => {
                labelRefs.current[idx] = el;
              }}
              className="arch-callout absolute top-0 left-0 flex items-center gap-1.5 whitespace-nowrap font-medium will-change-transform"
              style={{
                backgroundColor: "var(--surface)",
                color: "var(--ink)",
                borderColor: exposed
                  ? "var(--signal-red-border)"
                  : "var(--hairline-strong)",
              }}
            >
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-[1px]"
                style={{ backgroundColor: dotColor }}
              />
              <span>{t.short}</span>
            </div>
          );
        })}
      </div>

      {/* Minimal Architectural Orbit Hint Tag */}
      <div
        className="arch-callout pointer-events-none absolute top-2.5 right-2.5 text-[10px] font-semibold tracking-[0.06em]"
        style={{
          backgroundColor: "var(--surface)",
          color: "var(--ink-secondary)",
          borderColor: "var(--hairline)",
        }}
      >
        DRAG TO ORBIT
      </div>
    </div>
  );
}
