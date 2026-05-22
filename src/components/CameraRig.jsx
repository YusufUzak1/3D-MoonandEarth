import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Scroll-driven camera controller.
 * Maps scroll progress (0→1) to camera Z-position using multi-point interpolation.
 * Uses lerp damping for the "anti-gravity floating" sensation.
 *
 * Camera journey:
 *   progress=0.00 → Z=8   (Earth fills frame)
 *   progress=0.15 → Z=4   (Earth receding)
 *   progress=0.35 → Z=-8  (Deep void)
 *   progress=0.55 → Z=-25 (Moon approaching)
 *   progress=0.80 → Z=-42 (Moon fills frame)
 *   progress=1.00 → Z=-45 (Moon at rest)
 */

// Keyframe waypoints
const PROGRESS_KEYS = [0, 0.15, 0.35, 0.55, 0.80, 1.0];
const Z_VALUES      = [8,  4,   -8,   -25,  -42,  -45];

// Smooth interpolation between keyframes
function interpolateZ(progress) {
  const p = Math.max(0, Math.min(1, progress));

  // Find the segment
  for (let i = 0; i < PROGRESS_KEYS.length - 1; i++) {
    const p0 = PROGRESS_KEYS[i];
    const p1 = PROGRESS_KEYS[i + 1];
    if (p >= p0 && p <= p1) {
      const t = (p - p0) / (p1 - p0);
      // Smooth step for more organic feel
      const smoothT = t * t * (3 - 2 * t);
      return THREE.MathUtils.lerp(Z_VALUES[i], Z_VALUES[i + 1], smoothT);
    }
  }
  return Z_VALUES[Z_VALUES.length - 1];
}

// Lerp damping factor — lower = floatier
const DAMPING = 0.06;

export default function CameraRig({ scrollProgress }) {
  const currentZ = useRef(8);

  useFrame(({ camera }) => {
    const targetZ = interpolateZ(scrollProgress.current);

    // Smooth damped interpolation — the "anti-gravity" feel
    currentZ.current = THREE.MathUtils.lerp(currentZ.current, targetZ, DAMPING);
    camera.position.set(0, 0, currentZ.current);

    // Always look forward into the void
    camera.lookAt(0, 0, currentZ.current - 10);
  });

  return null;
}
