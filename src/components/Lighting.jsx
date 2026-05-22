import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Cinematic lighting that transitions with scroll progress.
 *
 * Phases (from video-to-website skill color zone concept):
 *   Earth phase (0–0.3): Warm sunlight from upper-right
 *   Void phase  (0.3–0.6): Light fades to near-zero
 *   Moon phase  (0.6–1.0): Cool harsh light from upper-left
 *
 * Ambient stays minimal (0.03) throughout — just enough
 * so objects have the faintest outline in the void.
 */

const EARTH_LIGHT_COLOR = new THREE.Color(0.99, 0.98, 0.83); // warm white #fdfbd3
const MOON_LIGHT_COLOR = new THREE.Color(0.91, 0.91, 1.0);   // cool blue-white #e8e8ff
const TEMP_COLOR = new THREE.Color();

export default function Lighting({ scrollProgress }) {
  const sunRef = useRef();
  const moonLightRef = useRef();

  useFrame(() => {
    const p = scrollProgress.current;

    // --- Sun light (Earth phase) ---
    if (sunRef.current) {
      // Intensity: full at 0, fades through 0.15–0.35, zero by 0.4
      let sunIntensity;
      if (p < 0.15) {
        sunIntensity = 2.0;
      } else if (p < 0.4) {
        sunIntensity = 2.0 * (1 - (p - 0.15) / 0.25);
      } else {
        sunIntensity = 0;
      }
      sunRef.current.intensity = Math.max(0, sunIntensity);

      // Warm color lerp to neutral as it fades
      const warmT = Math.min(1, p / 0.3);
      TEMP_COLOR.copy(EARTH_LIGHT_COLOR).lerp(MOON_LIGHT_COLOR, warmT);
      sunRef.current.color.copy(TEMP_COLOR);
    }

    // --- Moon light (Moon phase) ---
    if (moonLightRef.current) {
      // Intensity: zero before 0.5, ramps through 0.5–0.7, full by 0.7
      let moonIntensity;
      if (p < 0.5) {
        moonIntensity = 0;
      } else if (p < 0.7) {
        moonIntensity = 1.8 * ((p - 0.5) / 0.2);
      } else {
        moonIntensity = 1.8;
      }
      moonLightRef.current.intensity = Math.max(0, moonIntensity);
    }
  });

  return (
    <>
      {/* Minimal ambient — faintest definition in the void */}
      <ambientLight intensity={0.03} color="#ffffff" />

      {/* Earth sunlight — warm, from upper-right */}
      <directionalLight
        ref={sunRef}
        position={[5, 3, 8]}
        intensity={2.0}
        color={EARTH_LIGHT_COLOR}
        castShadow={false}
      />

      {/* Moon light — cool, from upper-left */}
      <directionalLight
        ref={moonLightRef}
        position={[-5, 3, -55]}
        intensity={0}
        color={MOON_LIGHT_COLOR}
        castShadow={false}
      />
    </>
  );
}
