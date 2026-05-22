import { useState, useEffect, useRef } from 'react';

/**
 * Immersive full-screen loader.
 * Since we use procedural shaders (no textures to load),
 * this serves as a cinematic introduction to the experience.
 *
 * Shows "ANTIGRAVITY" title → simulated progress → "scroll to begin"
 * Fades out after animation completes, then signals Lenis to init.
 */
export default function Loader({ onLoaded }) {
  const [progress, setProgress] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);
  const [hidden, setHidden] = useState(false);
  const hasFinished = useRef(false);

  // Simulate a cinematic loading sequence
  useEffect(() => {
    let frame;
    let start = null;
    const DURATION = 2200; // 2.2s total load animation

    function animate(timestamp) {
      if (!start) start = timestamp;
      const elapsed = timestamp - start;
      const p = Math.min(elapsed / DURATION, 1);

      // Ease-out cubic for natural feel
      const eased = 1 - Math.pow(1 - p, 3);
      setProgress(eased * 100);

      if (p < 1) {
        frame = requestAnimationFrame(animate);
      } else if (!hasFinished.current) {
        hasFinished.current = true;

        // Delay before fade
        setTimeout(() => setFadeOut(true), 800);

        // After fade, hide and init scroll
        setTimeout(() => {
          setHidden(true);
          onLoaded?.();
        }, 2400);
      }
    }

    // Small delay to let the title animation play
    const startTimer = setTimeout(() => {
      frame = requestAnimationFrame(animate);
    }, 800);

    return () => {
      clearTimeout(startTimer);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [onLoaded]);

  if (hidden) return null;

  const displayProgress = Math.round(progress);

  return (
    <div className={`loader-overlay ${fadeOut ? 'loaded' : ''}`}>
      <h1 className="loader-title">Antigravity</h1>

      <div className="loader-bar-track">
        <div
          className="loader-bar-fill"
          style={{ transform: `scaleX(${progress / 100})` }}
        />
      </div>

      <span className="loader-percent">
        {String(displayProgress).padStart(3, '0')}
      </span>

      <span className={`loader-hint ${displayProgress >= 100 ? 'visible' : ''}`}>
        scroll to begin
      </span>
    </div>
  );
}
