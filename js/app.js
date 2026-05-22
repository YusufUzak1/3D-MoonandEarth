/* ============================================
   ANTIGRAVITY — Scroll-Driven Video Experience
   Following video-to-website skill (§6a–§6i)
   ============================================ */

gsap.registerPlugin(ScrollTrigger);

// ─── Constants ───
const FRAME_COUNT = 121;
const FRAME_SPEED = 2.0;     // 1.8–2.2 per skill spec
const IMAGE_SCALE = 0.88;    // 0.82–0.90 per skill spec
const FRAME_PATH = 'frames/frame_';
const FRAME_EXT = '.webp';

// ─── State ───
const frames = [];
let currentFrame = -1;
let bgColor = '#000000';
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const canvasWrap = document.getElementById('canvas-wrap');
const scrollContainer = document.getElementById('scroll-container');
const heroSection = document.getElementById('hero');
const loader = document.getElementById('loader');
const loaderBar = document.getElementById('loader-bar');
const loaderPercent = document.getElementById('loader-percent');

// ─── §6a. Lenis Smooth Scroll (MANDATORY) ───
let lenis;

function initLenis() {
  lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    syncTouch: true,
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

// ─── §6b. Frame Preloader ───
function padNumber(n, len) {
  return String(n).padStart(len, '0');
}

function loadFrame(index) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      frames[index] = img;
      resolve(img);
    };
    img.onerror = reject;
    img.src = `${FRAME_PATH}${padNumber(index + 1, 4)}${FRAME_EXT}`;
  });
}

async function preloadFrames() {
  // Phase 1: Load first 10 frames immediately (fast first paint)
  const firstBatch = [];
  for (let i = 0; i < Math.min(10, FRAME_COUNT); i++) {
    firstBatch.push(loadFrame(i));
  }
  await Promise.all(firstBatch);

  // Draw first frame immediately
  resizeCanvas();
  drawFrame(0);

  // Phase 2: Load remaining frames, update progress
  let loaded = 10;
  const remaining = [];
  for (let i = 10; i < FRAME_COUNT; i++) {
    remaining.push(
      loadFrame(i).then(() => {
        loaded++;
        const percent = Math.round((loaded / FRAME_COUNT) * 100);
        loaderBar.style.width = percent + '%';
        loaderPercent.textContent = String(percent).padStart(3, '0');
      })
    );
  }
  await Promise.all(remaining);

  // All loaded — update to 100%
  loaderBar.style.width = '100%';
  loaderPercent.textContent = '100';
}

// ─── §6c. Canvas Renderer — Padded Cover Mode ───
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  ctx.scale(dpr, dpr);
}

function sampleBgColor(img) {
  // Sample from frame edge pixels
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = img.naturalWidth;
  tempCanvas.height = img.naturalHeight;
  const tempCtx = tempCanvas.getContext('2d');
  tempCtx.drawImage(img, 0, 0);

  // Sample 4 corners
  const samples = [
    tempCtx.getImageData(2, 2, 1, 1).data,
    tempCtx.getImageData(img.naturalWidth - 3, 2, 1, 1).data,
    tempCtx.getImageData(2, img.naturalHeight - 3, 1, 1).data,
    tempCtx.getImageData(img.naturalWidth - 3, img.naturalHeight - 3, 1, 1).data,
  ];

  // Average
  let r = 0, g = 0, b = 0;
  samples.forEach(s => { r += s[0]; g += s[1]; b += s[2]; });
  r = Math.round(r / 4);
  g = Math.round(g / 4);
  b = Math.round(b / 4);
  bgColor = `rgb(${r},${g},${b})`;
}

function drawFrame(index) {
  const img = frames[index];
  if (!img) return;

  const dpr = window.devicePixelRatio || 1;
  const cw = window.innerWidth;
  const ch = window.innerHeight;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;

  // Fill with sampled edge color BEFORE drawing (per skill §6c)
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}

// ─── §6d. Frame-to-Scroll Binding ───
function initFrameScrollBinding() {
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
      const index = Math.min(
        Math.floor(accelerated * FRAME_COUNT),
        FRAME_COUNT - 1
      );
      if (index !== currentFrame) {
        currentFrame = index;
        // Sample bg color every ~20 frames
        if (index % 20 === 0) {
          sampleBgColor(frames[index]);
        }
        requestAnimationFrame(() => drawFrame(currentFrame));
      }
    },
  });
}

// ─── §6e. Section Animation System ───
function setupSectionAnimation(section) {
  const type = section.dataset.animation;
  const persist = section.dataset.persist === 'true';
  const enter = parseFloat(section.dataset.enter) / 100;
  const leave = parseFloat(section.dataset.leave) / 100;
  const midpoint = (enter + leave) / 2;

  // Position section at midpoint (per skill spec)
  const containerHeight = scrollContainer.offsetHeight;
  section.style.top = (midpoint * containerHeight) + 'px';
  section.style.transform = 'translateY(-50%)';

  const children = section.querySelectorAll(
    '.section-label, .section-heading, .section-body, .section-note, .cta-button, .stat'
  );

  const tl = gsap.timeline({ paused: true });

  // Different entrance for each section (per skill: NEVER repeat consecutively)
  switch (type) {
    case 'fade-up':
      tl.from(children, {
        y: 50, opacity: 0, stagger: 0.12, duration: 0.9,
        ease: 'power3.out',
      });
      break;
    case 'slide-left':
      tl.from(children, {
        x: -80, opacity: 0, stagger: 0.14, duration: 0.9,
        ease: 'power3.out',
      });
      break;
    case 'slide-right':
      tl.from(children, {
        x: 80, opacity: 0, stagger: 0.14, duration: 0.9,
        ease: 'power3.out',
      });
      break;
    case 'scale-up':
      tl.from(children, {
        scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0,
        ease: 'power2.out',
      });
      break;
    case 'stagger-up':
      tl.from(children, {
        y: 60, opacity: 0, stagger: 0.15, duration: 0.8,
        ease: 'power3.out',
      });
      break;
    case 'clip-reveal':
      tl.from(children, {
        clipPath: 'inset(100% 0 0 0)', opacity: 0, stagger: 0.15,
        duration: 1.2, ease: 'power4.inOut',
      });
      break;
    default:
      tl.from(children, {
        y: 40, opacity: 0, stagger: 0.12, duration: 0.9,
        ease: 'power3.out',
      });
  }

  let hasPlayed = false;

  ScrollTrigger.create({
    trigger: scrollContainer,
    start: 'top top',
    end: 'bottom bottom',
    scrub: false,
    onUpdate: (self) => {
      const p = self.progress;

      if (p >= enter && p <= leave) {
        // In range — show
        section.style.opacity = '1';
        if (!hasPlayed) {
          tl.play();
          hasPlayed = true;
        }
      } else if (p > leave && persist) {
        // Past range but persists
        section.style.opacity = '1';
      } else {
        // Out of range
        if (!persist || p < enter) {
          section.style.opacity = '0';
          if (hasPlayed && !persist) {
            tl.reverse();
            hasPlayed = false;
          }
        }
      }
    },
  });
}

// ─── §6f. Counter Animations ───
function initCounters() {
  document.querySelectorAll('.stat-number').forEach((el) => {
    const target = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || '0');

    // Create a proxy object for GSAP to animate
    const obj = { val: 0 };

    ScrollTrigger.create({
      trigger: scrollContainer,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const section = el.closest('.scroll-section');
        const enter = parseFloat(section.dataset.enter) / 100;
        const leave = parseFloat(section.dataset.leave) / 100;

        if (self.progress >= enter && self.progress <= leave && obj.val === 0) {
          gsap.to(obj, {
            val: target,
            duration: 2,
            ease: 'power1.out',
            onUpdate: () => {
              if (decimals > 0) {
                el.textContent = obj.val.toFixed(decimals);
              } else {
                el.textContent = Math.round(obj.val).toLocaleString();
              }
            },
          });
        }
      },
    });
  });
}

// ─── §6g. Horizontal Text Marquee ───
function initMarquee() {
  document.querySelectorAll('.marquee-wrap').forEach((el) => {
    const speed = parseFloat(el.dataset.scrollSpeed) || -25;
    const text = el.querySelector('.marquee-text');

    gsap.to(text, {
      xPercent: speed,
      ease: 'none',
      scrollTrigger: {
        trigger: scrollContainer,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
      },
    });

    // Fade marquee in during middle section, out at edges
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: 'top top',
      end: 'bottom bottom',
      scrub: false,
      onUpdate: (self) => {
        const p = self.progress;
        let opacity = 0;
        // Visible from 20%–75% scroll
        if (p > 0.15 && p < 0.8) {
          if (p < 0.25) opacity = (p - 0.15) / 0.1;
          else if (p > 0.7) opacity = (0.8 - p) / 0.1;
          else opacity = 1;
        }
        el.style.opacity = opacity;
      },
    });
  });
}

// ─── §6h. Dark Overlay ───
function initDarkOverlay() {
  const overlay = document.getElementById('dark-overlay');
  // Stats section uses dark overlay (per skill: 0.88–0.92 opacity)
  const enter = 0.42;
  const leave = 0.64;
  const fadeRange = 0.04;

  ScrollTrigger.create({
    trigger: scrollContainer,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      let opacity = 0;
      if (p >= enter - fadeRange && p <= enter) {
        opacity = ((p - (enter - fadeRange)) / fadeRange) * 0.9;
      } else if (p > enter && p < leave) {
        opacity = 0.9;
      } else if (p >= leave && p <= leave + fadeRange) {
        opacity = 0.9 * (1 - (p - leave) / fadeRange);
      }
      overlay.style.opacity = opacity;
    },
  });
}

// ─── §6i. Circle-Wipe Hero Reveal ───
function initHeroTransition() {
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;

      // Hero fades out as scroll begins
      heroSection.style.opacity = Math.max(0, 1 - p * 15);

      // Canvas reveals via expanding circle clip-path
      const wipeProgress = Math.min(1, Math.max(0, (p - 0.01) / 0.06));
      const radius = wipeProgress * 75; // 0% to 75% viewport
      canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;

      // Once fully revealed, remove clip-path for performance
      if (wipeProgress >= 1 && canvasWrap.style.clipPath !== 'none') {
        // Keep the circle at full for slight delay before removing
        if (p > 0.1) {
          canvasWrap.style.clipPath = 'none';
        }
      }
    },
  });
}

// ─── Initialize ───
async function init() {
  resizeCanvas();

  // Load all frames
  await preloadFrames();

  // Hide loader with fade
  setTimeout(() => {
    loader.classList.add('done');

    // After fade transition completes, remove from DOM
    setTimeout(() => {
      loader.style.display = 'none';

      // Init everything
      initLenis();
      initFrameScrollBinding();
      initHeroTransition();
      initDarkOverlay();
      initMarquee();
      initCounters();

      // Setup section animations
      document.querySelectorAll('.scroll-section').forEach(setupSectionAnimation);

      // Handle resize
      window.addEventListener('resize', () => {
        resizeCanvas();
        if (currentFrame >= 0) drawFrame(currentFrame);
        // Reposition sections
        document.querySelectorAll('.scroll-section').forEach((section) => {
          const enter = parseFloat(section.dataset.enter) / 100;
          const leave = parseFloat(section.dataset.leave) / 100;
          const midpoint = (enter + leave) / 2;
          section.style.top = (midpoint * scrollContainer.offsetHeight) + 'px';
        });
      });
    }, 1600);
  }, 400);
}

// CTA button — scroll back to top
document.querySelector('.cta-button')?.addEventListener('click', (e) => {
  e.preventDefault();
  if (lenis) {
    lenis.scrollTo(0, { duration: 3 });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

init();
