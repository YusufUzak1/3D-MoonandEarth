import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Photorealistic procedural Earth with atmosphere glow.
 * Uses procedural shader materials instead of external textures
 * for zero-dependency, self-contained rendering.
 *
 * Layers:
 *   1. Earth sphere with procedural continent shader
 *   2. Cloud layer (semi-transparent, slowly rotating)
 *   3. Atmospheric Fresnel glow (blue rim light, additive blending)
 */

// ─── Procedural Earth Shader ───
const earthVertexShader = `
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

const earthFragmentShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;

  // Simplex-like noise for continent shapes
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                       -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1;
    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
           + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
                            dot(x12.zw,x12.zw)), 0.0);
    m = m*m; m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm(vec2 p) {
    float f = 0.0;
    f += 0.5000 * snoise(p); p *= 2.02;
    f += 0.2500 * snoise(p); p *= 2.03;
    f += 0.1250 * snoise(p); p *= 2.01;
    f += 0.0625 * snoise(p);
    return f;
  }

  void main() {
    vec2 uv = vUv;

    // Generate continent mask using layered noise
    float continentNoise = fbm(uv * vec2(8.0, 4.0) + vec2(1.7, 0.5));
    continentNoise += 0.3 * fbm(uv * vec2(16.0, 8.0) + vec2(3.2, 1.8));

    // Latitude-based bias (more land in northern hemisphere)
    float latBias = smoothstep(0.1, 0.4, uv.y) * smoothstep(0.95, 0.7, uv.y);
    continentNoise += latBias * 0.15;

    // Ice caps
    float polarNorth = smoothstep(0.88, 0.95, uv.y);
    float polarSouth = smoothstep(0.12, 0.05, uv.y);

    // Threshold for land vs ocean
    float landMask = smoothstep(-0.02, 0.05, continentNoise);

    // Colors
    vec3 deepOcean = vec3(0.02, 0.05, 0.18);
    vec3 shallowOcean = vec3(0.04, 0.12, 0.28);
    vec3 coast = vec3(0.06, 0.16, 0.12);
    vec3 lowland = vec3(0.12, 0.28, 0.08);
    vec3 highland = vec3(0.22, 0.18, 0.08);
    vec3 mountain = vec3(0.35, 0.28, 0.18);
    vec3 snow = vec3(0.92, 0.94, 0.96);

    // Ocean depth variation
    float oceanDepth = smoothstep(-0.4, 0.0, continentNoise);
    vec3 oceanColor = mix(deepOcean, shallowOcean, oceanDepth);

    // Land elevation variation
    float elevation = smoothstep(0.0, 0.4, continentNoise);
    vec3 landColor = mix(coast, lowland, smoothstep(0.0, 0.2, elevation));
    landColor = mix(landColor, highland, smoothstep(0.2, 0.5, elevation));
    landColor = mix(landColor, mountain, smoothstep(0.5, 0.8, elevation));

    // Combine land and ocean
    vec3 surfaceColor = mix(oceanColor, landColor, landMask);

    // Apply ice caps
    surfaceColor = mix(surfaceColor, snow, polarNorth);
    surfaceColor = mix(surfaceColor, snow, polarSouth);

    // Lighting
    vec3 viewDir = normalize(-vPosition);
    float diffuse = max(dot(vNormal, normalize(vec3(1.0, 0.5, 1.0))), 0.0);
    float ambient = 0.06;

    // Specular for oceans (shiny water)
    float specular = 0.0;
    if (landMask < 0.5) {
      vec3 halfDir = normalize(viewDir + normalize(vec3(1.0, 0.5, 1.0)));
      specular = pow(max(dot(vNormal, halfDir), 0.0), 40.0) * 0.6;
    }

    vec3 finalColor = surfaceColor * (ambient + diffuse) + vec3(specular);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

// ─── Cloud Layer Shader ───
const cloudVertexShader = `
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

const cloudFragmentShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                       -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
           + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
                            dot(x12.zw,x12.zw)), 0.0);
    m = m*m; m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  void main() {
    vec2 uv = vUv;

    float cloud = 0.0;
    cloud += 0.5 * snoise(uv * vec2(10.0, 5.0));
    cloud += 0.25 * snoise(uv * vec2(20.0, 10.0) + vec2(0.5, 0.3));
    cloud += 0.125 * snoise(uv * vec2(40.0, 20.0) + vec2(1.2, 0.7));

    // Sharpen cloud edges
    float alpha = smoothstep(0.05, 0.25, cloud) * 0.45;

    // Slightly brighter at edges (atmospheric scattering)
    vec3 viewDir = normalize(-vPosition);
    float rim = 1.0 - max(dot(viewDir, vNormal), 0.0);
    alpha *= (1.0 + rim * 0.3);

    gl_FragColor = vec4(1.0, 1.0, 1.0, alpha);
  }
`;

// ─── Atmosphere Shader ───
const atmosphereVertexShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const atmosphereFragmentShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vec3 viewDir = normalize(-vPosition);
    float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 4.0);
    vec3 glowColor = vec3(0.3, 0.6, 1.0);
    gl_FragColor = vec4(glowColor, fresnel * 0.7);
  }
`;

export default function Earth() {
  const earthRef = useRef();
  const cloudsRef = useRef();
  const groupRef = useRef();

  useFrame((_, delta) => {
    if (earthRef.current) {
      earthRef.current.rotation.y += delta * 0.04;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.06;
      cloudsRef.current.rotation.x += delta * 0.005;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* Earth sphere — procedural continents */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[2, 64, 64]} />
        <shaderMaterial
          vertexShader={earthVertexShader}
          fragmentShader={earthFragmentShader}
        />
      </mesh>

      {/* Cloud layer */}
      <mesh ref={cloudsRef}>
        <sphereGeometry args={[2.02, 64, 64]} />
        <shaderMaterial
          vertexShader={cloudVertexShader}
          fragmentShader={cloudFragmentShader}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Atmospheric glow */}
      <mesh scale={[1.18, 1.18, 1.18]}>
        <sphereGeometry args={[2, 64, 64]} />
        <shaderMaterial
          vertexShader={atmosphereVertexShader}
          fragmentShader={atmosphereFragmentShader}
          transparent
          side={THREE.BackSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}
