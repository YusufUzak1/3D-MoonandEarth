# Antigravity — 3D Scrollytelling 🌍🌖

A cinematic, scroll-driven web experience taking you on a journey from the Moon back to Earth through the void of space.

Built using a high-performance **vanilla HTML5 Canvas frame-rendering engine**, GSAP ScrollTrigger, and Lenis smooth scrolling. The project transforms a high-quality video sequence into a fully interactive scroll-bound website.

## 🚀 Features

- **Canvas Frame Engine:** Extracts and renders 121 high-res WebP frames directly to an HTML5 canvas for buttery-smooth playback tied strictly to the user's scroll position.
- **Cinematic Choreography:** Powered by GSAP ScrollTrigger, featuring 5 distinct scroll sections with unique entrance animations (fade-up, slide-left, stagger-up, etc.) so no two sections feel the same.
- **Smooth Scrolling:** Integrated with Lenis for an "anti-gravity" floating scroll sensation.
- **Dynamic Background Sampling:** The canvas intelligently samples the corner pixels of the video frames to fill the background, creating a seamless edge-to-edge transition.
- **Premium Aesthetics:** Features distinctive typography (`Cormorant Garamond` & `DM Sans`), dynamic counters, horizontal marquees, and a cinematic circle-wipe reveal.

## 🛠️ Technology Stack

- **HTML5 Canvas:** For high-performance image sequence rendering.
- **CSS3:** Custom properties, CSS Grid/Flexbox, and advanced animations.
- **GSAP (GreenSock):** Core animation engine and ScrollTrigger for scroll-linked timelines.
- **Lenis:** Smooth scroll library synced directly to GSAP's ticker.
- **FFmpeg:** Used to extract and optimize video frames into WebP format.

## ⚙️ Running Locally

Because the project relies on fetching local image frames via JavaScript, it needs to be run through a local HTTP server (to avoid CORS issues).

1. **Clone the repository:**
   ```bash
   git clone https://github.com/YusufUzak1/3D-MoonandEarth.git
   cd 3D-MoonandEarth
   ```

2. **Serve the directory:**
   You can use any local static server. For example, using `npx`:
   ```bash
   npx serve .
   ```

3. **View the project:**
   Open the provided local URL (usually `http://localhost:3000` or `http://localhost:5175`) in your web browser.

## 📁 Project Structure

```text
3D-MoonandEarth/
├── index.html          # Main HTML structure and section choreography
├── css/
│   └── style.css       # Design system, layout, and premium typography
├── js/
│   └── app.js          # The core scroll engine, canvas renderer, and GSAP logic
└── frames/             # 121 optimized WebP frames extracted from the source video
```

## 🎨 Design Philosophy

This project strictly adheres to premium frontend design principles:
- **No generic glassmorphism:** Text sits beautifully on clean, dark backgrounds.
- **Massive Typography:** Huge display fonts create a bold, editorial feel.
- **Performance First:** By preloading optimized WebP frames in phases and drawing them to a canvas, we bypass the heavy overhead of standard video playback or complex WebGL libraries for this specific use-case.
