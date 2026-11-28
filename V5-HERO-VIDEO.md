# V5 — Cinematic Hero Video

This is a frontend-only upgrade of the V4 Violet Motion edition. It replaces the hero's live canvas orb with an original eight-second, square, 720 × 720, 24fps violet energy video designed for the right-hand visual area. The existing CMS-driven heading, photograph, text and buttons remain HTML. The V4 animated projects, AI demo and FAQ are unchanged.

## Media and permissions

- `public/assets/visuals/hero-energy.mp4` — H.264, silent, fast-start.
- `public/assets/visuals/hero-energy.webm` — VP9, silent, alternate format.
- `public/assets/visuals/hero-energy-poster.webp` — original frame.
- `scripts/render-hero-video.py` — reproducible procedural artwork, no outside source footage, textures or music. Optional generation requires numpy, OpenCV and ffmpeg; no new website dependencies.
- Existing project image permissions still need independent confirmation; this release adds no client media.

## Playback

`public/hero-video.js` loads one supported video format only when the video is in view, the tab is visible, motion is enabled, viewport width exceeds 600px, and the browser does not report data saver. The fallback poster is visible immediately and remains when video cannot play. Mobile widths 600px and below intentionally use the still poster. The existing Motion pause control and OS reduced-motion preference also stop video. No audio or autoplay attribute is used; the controller requests muted inline playback. The animation is decorative and hidden from assistive technology.

## Integrate

Use the supplied complete source ZIP for a fresh checkout, or apply the V4-to-V5 binary Git patch on a clean feature branch based on the exact V4 source. If the latest repo differs, manually reconcile differences; never overwrite newer CMS changes or secrets. Keep the existing Vercel configuration and environment settings.

1. Create `feature/portfolio-v5-hero-video`.
2. Run `git apply --check /path/to/portfolio-v5-from-v4.patch` then `git apply /path/to/portfolio-v5-from-v4.patch` if the branch matches V4.
3. Run `npm ci`, `npm run lint:html`, `npm run build`.
4. On Vercel Preview, check hero at 390, 768, 1024, 1440px; confirm headline/buttons remain readable, media loops, paused and offscreen states work, browser reduced motion and data saver fall back, CMS/admin/contact still work.
5. Review Lighthouse and preview before merging. No production changes have been made by this package.

Verified locally: HTML source contract, JS syntax, video metadata and full decoding for both formats. Full Next.js build/browser rendering and deployment require a configured environment.
