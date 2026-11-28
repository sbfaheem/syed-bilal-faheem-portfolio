# V7 — Awwwards-inspired immersive portfolio

## Scope and creative direction
V7 extends the V6 original WebGL homepage hero to the five public portfolio pages (Home, Portfolio, Services, Awards, Contact). It adds 36 decorative 3D chapter/footer scenes with 20 geometry motifs. The original black/violet aesthetic, all text, navigation, links, CMS-managed content, AI receptionist simulation and existing animated project previews remain. Admin pages and separate linked project microsites retain their distinct original layouts; external project sites are not modified. The Awwwards reference is inspiration only, not an asset source.

## What changed
- `public/chapter-geometry.js`: procedural 3D geometry, perspective projection, depth ordering, and directional shading.
- `public/chapter-motion.js`: shared viewport-aware Canvas renderer, pointer and scroll parallax, mobile rendering at roughly 15 fps and desktop at roughly 30 fps, capped pixel ratio, offscreen suspension, visibility handling and cleanup.
- `public/assets/chapters/*.svg`: original, deterministic static illustrations for fallback (reduced motion, paused, data-saving, no JS or no Canvas).
- `public/{home,portfolio-page,services-page,awards-page,contact-page}.html`: scene markup in every section except the existing V6 homepage hero, and in each footer.
- `public/style.css`: section composition, visual system, responsive stage sizing, subtle 3D card hover effects.
- `public/scroll-effects.js`: initialization and disposal of chapter renderer using existing route lifecycle.
- `scripts/v7-chapters.json`, `scripts/generate-chapter-posters.mjs`, `scripts/validate-site.mjs`: coverage manifest, reproducible poster generator and static checks.

No new npm packages, remotely sourced 3D models, footage, textures or music. V6's hero remains WebGL; the new chapter scenes are mathematically projected 3D objects drawn on Canvas 2D, not 36 separate WebGL contexts. Existing media licensing still needs confirmation. The original V6 WebGL shader's production rendering remains unverified.

## Preview and testing
1. Fetch latest GitHub code and create `feature/portfolio-v7-immersive`. Apply the V6→V7 patch only if the baseline matches V6. Otherwise reconcile the full source or original→V7 patch against current code. Do not overwrite newer edits.
2. `npm ci`, `npm run lint:html`, `npm run build`. If npm cannot resolve dependencies, inspect the repository's package lock, registry access and project configuration before changing dependencies.
3. `npm run dev` and test every route and section at 390px, 768px, 1024px, 1440px. Scroll through each section, confirm each scene moves, check pointer interaction, pause toggle, reduced motion, mobile FPS and content visibility. Verify no excessive CPU/GPU use or layout shifts. Test V6 hero WebGL and fallback.
4. Test route transitions, CMS-driven project changes, admin login, database, contact forms, links, media previews, receptionist simulation, accessibility and keyboard navigation. Run Lighthouse in Vercel preview; fix regressions before merge.
5. Push only the feature branch and create a PR and Vercel preview. Merge only after review. Keep the existing project, Vercel URL, environment settings and deployment configuration. Roll back by reverting the merge or redeploying the prior known-good Vercel deployment.

## Verification performed
- Static validation and source geometry checks passed for all 36 chapters/footers and the retained V6 hero.
- Existing template content exactly matched V6 after removing the new chapter inserts.
- Isolated Chromium test with actual templates and inline CSS/geometry/controller (external resources and existing scripts excluded): all 36 scenes rendered; motion pause and no horizontal overflow verified at 1440px on all five pages. At 390px, the homepage's first scene rendered without horizontal overflow. Reduced-motion fallback verified. No page errors in this isolated test.
- Not a full Next.js app browser test: local URL navigation was blocked by administrator policy. `npm run build` returned `next: not found` due missing installed dependencies. Existing live CMS, API routes, full production build, WebGL shader, Lighthouse, deployment and full device matrix require testing in the user's environment. No GitHub push or deployment was performed.
