import * as THREE from "three";

const TEXTURE_KEYS = [
  "map",
  "alphaMap",
  "aoMap",
  "bumpMap",
  "displacementMap",
  "emissiveMap",
  "envMap",
  "lightMap",
  "metalnessMap",
  "normalMap",
  "roughnessMap",
  "specularMap",
] as const;

function disposeMaterial(mat: THREE.Material) {
  const record = mat as unknown as Record<string, unknown>;
  for (const key of TEXTURE_KEYS) {
    const tex = record[key];
    if (tex && typeof (tex as THREE.Texture).dispose === "function") {
      (tex as THREE.Texture).dispose();
    }
  }
  mat.dispose();
}

/**
 * Traverses a Three.js scene graph and disposes every geometry, material,
 * texture, tracked resource, and renderer allocation to prevent WebGL memory leaks.
 */
export function disposeThreeResources(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  extraDisposables: Iterable<{ dispose: () => void }> = []
) {
  const disposed = new Set<unknown>();

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh | THREE.Line | THREE.Points;
    if (mesh.geometry && !disposed.has(mesh.geometry)) {
      mesh.geometry.dispose();
      disposed.add(mesh.geometry);
    }

    const material = (mesh as { material?: THREE.Material | THREE.Material[] })
      .material;
    if (Array.isArray(material)) {
      for (const m of material) {
        if (m && !disposed.has(m)) {
          disposeMaterial(m);
          disposed.add(m);
        }
      }
    } else if (material && !disposed.has(material)) {
      disposeMaterial(material);
      disposed.add(material);
    }
  });

  for (const item of extraDisposables) {
    if (item && !disposed.has(item)) {
      item.dispose();
      disposed.add(item);
    }
  }

  scene.clear();
  renderer.renderLists.dispose();
  renderer.dispose();
}

export interface RenderLoopController {
  /** Ensures a single frame renders or the loop restarts if currently visible. */
  wake: () => void;
  /** Stops rAF and removes IntersectionObserver + visibilitychange listeners. */
  dispose: () => void;
}

/**
 * Manages a Three.js requestAnimationFrame loop that automatically pauses
 * when scrolled off-screen (IntersectionObserver) or when the browser tab
 * is hidden (document.hidden), resuming cleanly with zero dt spikes.
 */
export function createVisibilityAwareLoop(
  element: HTMLElement,
  onFrame: (now: number, dt: number) => void
): RenderLoopController {
  let rafId = 0;
  let running = false;
  let isIntersecting = true;
  let isTabVisible = typeof document === "undefined" ? true : !document.hidden;
  let lastTime = performance.now();
  let disposed = false;

  const tick = (now: number) => {
    if (disposed || !running) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
    lastTime = now;
    onFrame(now, dt);
  };

  const stop = () => {
    if (!running) return;
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const start = () => {
    if (disposed || running || !isIntersecting || !isTabVisible) return;
    running = true;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  const observer =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            isIntersecting = entry ? entry.isIntersecting : true;
            if (isIntersecting && isTabVisible) {
              start();
            } else {
              stop();
            }
          },
          { rootMargin: "80px 0px", threshold: 0.01 }
        )
      : null;

  observer?.observe(element);

  const onVisibilityChange = () => {
    isTabVisible = !document.hidden;
    if (isTabVisible && isIntersecting) {
      start();
    } else {
      stop();
    }
  };

  document.addEventListener("visibilitychange", onVisibilityChange);
  start();

  return {
    wake() {
      if (disposed) return;
      if (isIntersecting && isTabVisible) {
        if (!running) {
          start();
        }
      }
    },
    dispose() {
      disposed = true;
      stop();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    },
  };
}
