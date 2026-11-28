# Portfolio V3 — Spatial interaction and goal-first design

## Baseline and audit scope
Based on the supplied V2 source archive (not the current production deployment, which could not be fetched). Original markup uses server-rendered HTML templates, existing CMS keys, and a shared route-aware scroll controller. Existing V2 already has a simulated AI receptionist, animated counters, skill filters, and basic hover lighting. The principal V3 opportunities were a more direct business CTA, earlier hands-on interactions, and actual spatial depth rather than additional decorative reveals.

## V3 implementation
- Hero: added service positioning, changed primary CTA to Explore Solutions, and added cursor-responsive CSS perspective to the portrait and floating technology cards. Original CMS-managed hero headline and portrait retained.
- Solutions: new four-goal chooser linked to AI, software, data, and creative-media offerings; links lead to the existing demo, services/portfolio, and preselected contact category. Animated Canvas 2D projection of real 3D vertex coordinates (orbits, cuboids, and data bars) changes by selection. This is not a WebGL/Three.js scene.
- AI receptionist: moved the V2 simulation earlier in the homepage; still local and scripted, with no real appointments or voice calls.
- Projects and services: delegated pointer tilt works on dynamically rendered cards; keyboard focus clears tilt. No new dependencies, no changes to CMS/admin/database APIs or Vercel configuration.
- Motion: 3D canvas animation runs only while visible; pauses when tab is hidden, when system reduced-motion is set, or when existing motion toggle is paused. Fine-pointer tilt is disabled on touch. Static geometry and all links remain available when motion is disabled.
- Metadata: updated general portfolio title/description to include AI automation and SaaS; no rankings promised.

## Files changed relative to V2
`public/home.html`, `public/style.css`, `public/spatial-experience.js`, `public/scroll-effects.js`, `app/layout.jsx`, `scripts/validate-site.mjs`, this guide. Existing CMS bindings and contact details retained. New copy is static rather than CMS-editable. The V2 README is included as historical context.

## Checks performed
- `npm run lint:html`: passed including new V3 source assertions.
- `node --check` for spatial-experience.js, scroll-effects.js, next-generation.js: passed.
- Full production build not verified: offline npm installation could not retrieve required dependencies. Browser test was blocked by the environment before navigation. Visual, accessibility, interaction, actual CMS/database and Vercel performance checks remain required.

## Safe integration
Full ZIP is for reference or a fresh working copy. The separate V2-to-V3 patch applies only to the prior V2 source, not unmodified original main. If production is not already on V2, use the full original-to-V3 patch. Always inspect current branch and preserve newer content before applying; never overwrite production files indiscriminately.

1. In an up-to-date local clone, ensure the working tree is clean. Run `git fetch origin` and create a review branch from the latest production base, e.g. `git switch -c feature/portfolio-v3 origin/main`.
2. Choose the matching patch. Run `git apply --check /path/to/patch` and only then `git apply /path/to/patch`. If checks fail, manually merge conflicts instead of forcing.
3. Run `npm ci`, `npm run lint:html`, `npm run build`, then `npm run dev`. Use existing configured environment variables; never commit them.
4. At 390, 768, 1024, and 1440 CSS px, check hero, cards, navigation, goal chooser (all four choices and links), receptionist (all four industries, all steps), and contact query parameter. Check reduced-motion, keyboard focus, scroll and navigation cleanup; ensure no console errors or clipping. Confirm existing admin login, project editing, image uploads, and site content requests on a safe preview environment, using nonproduction test data if writing anything. Use Lighthouse on Vercel preview to establish performance and accessibility baseline.
5. Commit reviewed changes, push review branch, open PR, check Vercel preview, merge only after approval. No upload or deployment was performed here.

Security: the original project documents a default admin credential. Verify production password has been changed, rotate if necessary, and review public documentation and server configuration before deploying. No security/authentication redesign is included.
