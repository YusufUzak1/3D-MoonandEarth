import { useState, useCallback, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import Scene from './components/Scene';
import Loader from './components/Loader';
import { useLenis } from './hooks/useLenis';
import { useScrollProgress } from './hooks/useScrollProgress';
import './App.css';

/**
 * Root application component.
 *
 * Architecture:
 *   1. Fixed <Canvas> — full viewport, pitch-black, behind scroll container
 *   2. #scroll-container — 500vh transparent div driving GSAP ScrollTrigger
 *   3. <Loader> — cinematic intro overlay
 *   4. Planet labels — subtle typography fading with scroll
 *   5. Scroll indicator — appears after load, fades on first scroll
 */

function LenisProvider() {
  useLenis();
  return null;
}

function OverlayUI() {
  const [earthOpacity, setEarthOpacity] = useState(1);
  const [moonOpacity, setMoonOpacity] = useState(0);
  const [showScrollIndicator, setShowScrollIndicator] = useState(false);
  const rafRef = useRef(null);

  // Show scroll indicator after loader finishes
  useEffect(() => {
    const timer = setTimeout(() => setShowScrollIndicator(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  // Track scroll for label opacity
  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY || window.pageYOffset;
      const scrollContainer = document.getElementById('scroll-container');
      if (!scrollContainer) {
        rafRef.current = requestAnimationFrame(update);
        return;
      }
      const maxScroll = scrollContainer.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        rafRef.current = requestAnimationFrame(update);
        return;
      }
      const progress = Math.max(0, Math.min(1, scrollTop / maxScroll));

      // Earth label: visible at 0–0.12, fades out 0.12–0.3
      let eOp = 0;
      if (progress < 0.12) eOp = 1;
      else if (progress < 0.3) eOp = 1 - (progress - 0.12) / 0.18;
      setEarthOpacity(eOp);

      // Moon label: invisible until 0.7, fades in 0.7–0.85
      let mOp = 0;
      if (progress > 0.85) mOp = 1;
      else if (progress > 0.7) mOp = (progress - 0.7) / 0.15;
      setMoonOpacity(mOp);

      // Hide scroll indicator once scrolling starts
      if (progress > 0.02) setShowScrollIndicator(false);

      rafRef.current = requestAnimationFrame(update);
    };

    rafRef.current = requestAnimationFrame(update);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <>
      <div
        className="planet-label planet-label--earth"
        style={{ opacity: earthOpacity }}
      >
        Earth
      </div>
      <div
        className="planet-label planet-label--moon"
        style={{ opacity: moonOpacity }}
      >
        Moon
      </div>
      <div className={`scroll-indicator ${showScrollIndicator ? 'visible' : ''}`}>
        <span className="scroll-indicator-text">Scroll</span>
        <div className="scroll-indicator-line" />
      </div>
    </>
  );
}

function SceneWithScroll() {
  const scrollProgress = useScrollProgress();
  return <Scene scrollProgress={scrollProgress} />;
}

export default function App() {
  const [ready, setReady] = useState(false);

  const handleLoaded = useCallback(() => {
    setReady(true);
  }, []);

  return (
    <>
      {/* Fixed 3D Canvas */}
      <div className="canvas-container">
        <Canvas
          camera={{ position: [0, 0, 8], fov: 45, near: 0.1, far: 200 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
          }}
          onCreated={({ gl }) => {
            gl.toneMapping = 2; // ACESFilmicToneMapping
            gl.toneMappingExposure = 1.0;
          }}
          dpr={[1, 2]}
          style={{ background: '#000000' }}
        >
          <color attach="background" args={['#000000']} />
          <SceneWithScroll />
        </Canvas>
      </div>

      {/* Transparent scroll container — drives GSAP progress */}
      <div id="scroll-container" />

      {/* Overlay UI — labels, scroll indicator */}
      <OverlayUI />

      {/* Cinematic loader */}
      <Loader onLoaded={handleLoaded} />

      {/* Initialize Lenis only after loader completes */}
      {ready && <LenisProvider />}
    </>
  );
}
