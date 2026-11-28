# V6 — Spatial hero
Reference: https://www.awwwards.com/inspiration/3d-website-i-creative-technology-the-drop-for-creatives (PeachWeb / The Drop for Creatives).
Original implementation inspired by spatial depth, a floating sphere, dark terrain, reflection and scroll movement. No reference assets, code, models, video, textures or music were copied. The procedural WebGL shader creates its own violet sphere, geometric pillars and reflective ground. Existing V5 video and poster are fallback assets.

## Changes
- `public/home.html`: decorative full-width canvas behind existing CMS-backed content; retains CTA, photo and navigation.
- `public/immersive-hero.js`: original WebGL raymarched scene; pointer and normal scroll camera motion; capped resolution and approximately 30fps rendering; stops offscreen, in hidden tabs, on motion pause, on data-saving or reduced-motion settings; fallback on unavailable WebGL or context loss.
- `public/hero-video.js`: pauses the existing video while the live scene is active, resumes fallback when appropriate.
- `public/scroll-effects.js`: integrates scene setup and teardown.
- `public/style.css`: spatial overlay, responsive fallback and preserved text contrast.
- `scripts/validate-site.mjs`: static checks for new scene contract.

## Verification
HTML validation and JS syntax checks passed. Chromium local navigation was blocked by the environment; isolated Chromium WebGL context creation returned null. GPU shader compilation/rendering, responsive interaction, production build and live CMS regression are NOT verified. The scene therefore requires testing on a WebGL-enabled browser before publishing. No external package dependencies added.

## Safe deployment
Apply patch to a clean feature branch based on matching V5, or reconcile ZIP against latest source. Run `npm ci`, `npm run lint:html`, `npm run build`. Test Vercel preview at 1440, 1024, 768, 390px. Verify canvas scene renders on desktop, pointer and scroll respond, no horizontal overflow or obscured copy, reduced motion and pause restore static media, WebGL-disabled browser displays fallback, route transitions clean up resources, and CMS/API behavior is unchanged. Review before merging. If scene performance or shader errors occur, preserve V5 by reverting the V6 commit. No production deployment performed.
