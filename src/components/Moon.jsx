import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Procedural Moon with GLSL crater surface shader.
 * No external textures — fully self-contained.
 * Positioned at Z=-50, far behind Earth in the void.
 */

const moonVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const moonFragmentShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;

  // Hash and noise functions for crater generation
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float f = 0.0;
    f += 0.5000 * noise(p); p *= 2.02;
    f += 0.2500 * noise(p); p *= 2.03;
    f += 0.1250 * noise(p); p *= 2.01;
    f += 0.0625 * noise(p); p *= 2.04;
    f += 0.0312 * noise(p);
    return f;
  }

  // Generate crater at position with radius
  float crater(vec2 uv, vec2 center, float radius) {
    float d = length(uv - center);
    // Crater rim (bright ring) and interior (dark depression)
    float rim = smoothstep(radius, radius * 0.85, d) * smoothstep(radius * 0.7, radius * 0.85, d);
    float interior = smoothstep(radius * 0.8, radius * 0.1, d);
    return -interior * 0.4 + rim * 0.25;
  }

  void main() {
    vec2 uv = vUv;

    // Base surface color (lunar grey)
    vec3 baseColor = vec3(0.42, 0.40, 0.38);

    // Surface height variation (mare vs highland)
    float highland = fbm(uv * vec2(6.0, 3.0) + vec2(5.3, 2.1));
    float mare = fbm(uv * vec2(4.0, 2.0) + vec2(0.7, 8.3));

    // Mare (dark basaltic plains) — darker patches
    float mareMask = smoothstep(0.45, 0.6, mare);
    vec3 mareColor = vec3(0.22, 0.21, 0.20);
    vec3 highlandColor = vec3(0.48, 0.46, 0.43);

    vec3 surfaceColor = mix(highlandColor, mareColor, mareMask);

    // Fine detail noise
    float detail = fbm(uv * vec2(30.0, 15.0));
    surfaceColor += (detail - 0.5) * 0.08;

    // Generate several craters
    float craterEffect = 0.0;
    craterEffect += crater(uv, vec2(0.3, 0.5), 0.08);
    craterEffect += crater(uv, vec2(0.55, 0.35), 0.05);
    craterEffect += crater(uv, vec2(0.7, 0.6), 0.07);
    craterEffect += crater(uv, vec2(0.2, 0.3), 0.04);
    craterEffect += crater(uv, vec2(0.45, 0.7), 0.06);
    craterEffect += crater(uv, vec2(0.8, 0.4), 0.035);
    craterEffect += crater(uv, vec2(0.15, 0.65), 0.05);
    craterEffect += crater(uv, vec2(0.6, 0.2), 0.045);
    craterEffect += crater(uv, vec2(0.85, 0.75), 0.055);
    craterEffect += crater(uv, vec2(0.35, 0.85), 0.03);
    // Small craters
    craterEffect += crater(uv, vec2(0.1, 0.45), 0.02);
    craterEffect += crater(uv, vec2(0.5, 0.55), 0.025);
    craterEffect += crater(uv, vec2(0.75, 0.15), 0.018);
    craterEffect += crater(uv, vec2(0.9, 0.55), 0.022);
    craterEffect += crater(uv, vec2(0.42, 0.12), 0.016);

    surfaceColor += craterEffect;

    // Lighting
    float diffuse = max(dot(vNormal, normalize(vec3(-1.0, 0.5, -1.0))), 0.0);
    float ambient = 0.06;

    vec3 finalColor = surfaceColor * (ambient + diffuse * 0.95);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export default function Moon() {
  const moonRef = useRef();

  useFrame((_, delta) => {
    if (moonRef.current) {
      moonRef.current.rotation.y += delta * 0.015;
    }
  });

  return (
    <group position={[0, 0, -50]}>
      <mesh ref={moonRef}>
        <sphereGeometry args={[2, 64, 64]} />
        <shaderMaterial
          vertexShader={moonVertexShader}
          fragmentShader={moonFragmentShader}
        />
      </mesh>
    </group>
  );
}
