# V4 — Violet Motion / project showcase

This is a frontend upgrade based on the provided dark violet SaaS design reference. It uses original procedural graphics, not the reference image itself as a site asset. The code is based on the supplied V3 ZIP, not a fresh clone of production. No GitHub upload or deployment was performed.

## Changes
- Public pages: near-black and violet visual language, lighter hero typography, white primary CTA, dark panels and violet contact glow. Profile photo retained in a compact CMS-linked identity card.
- Original Canvas 2D perspective-projected energy orb (not WebGL), with static SVG fallback, pointer response, visibility-based animation and reduced-motion/pause safeguards.
- Existing project and dashboard thumbnails animate on entering view and hover with restrained zoom/pan and light sweeps. CMS-managed images and flagship selections are retained. CMS updates rebind the previews. Enterprise links come from the uploaded CMS defaults; links open the original sites instead of embedding them.
- Local illustrative SVG previews for Monthly Expense Dashboard and Qaza Namaz Tracker when there is no uploaded image. Clearly marked as illustrations, not screenshots or actual data. Plan My Trip uses its existing project image.
- FAQ and preserved AI simulation, solution explorer, work history, credentials, contact routes, API routes, Vercel configuration, package manifest and database code.
- Violet styling deliberately takes precedence over some existing public theme colors. CMS theme settings remain stored; the original selection labels are not changed. If alternative themes must fully control every public accent, adjust the scoped V4 CSS before release.

## Media rights / review before publication
No third-party images or videos were newly downloaded, copied, hotlinked, embedded, or extracted for V4. The new SVGs and procedural animation are original implementations with no external media dependencies. The existing repository thumbnails, portrait and any CMS-supplied media were retained at the user's request; their ownership/licensing was not verified. Confirm authorization to use them in a public professional portfolio, including permission to animate them, and replace/remove anything not authorized. Attribution alone does not provide permission. The client sites and third-party trademarks remain their owners' property; preserve existing contribution credit. Existing media (including any previously configured external URLs) is not a guarantee of clearance. Never scrape a client video, bypass embed restrictions, or capture logged-in/private data. For future media, use your own recording of a product you own with test data, or licensed assets with documented scope and permission. The links are from existing source defaults and have not all been verified live. No external assets were fetched as part of this change.

## Safe release
1. Save local changes; fetch the latest GitHub repository and create a feature/portfolio-v4-violet branch. If using the patch, select the base that matches your repository (original or V3); review and resolve conflicts instead of overwriting newer code.
2. Run `npm ci`, `npm run lint:html`, `npm run build` and `npm run dev`. Use your existing environment variables; never commit production secrets.
3. Review at 390, 768, 1024 and 1440 px. Verify hero, keyboard focus, animation toggle and OS reduced-motion, offscreen animation stop, project image and link behavior, CMS update, FAQ, AI simulation and all forms. Confirm assets are licensed and images/data sanitized. Check devtools console, Lighthouse and accessibility; test admin with appropriate staging credentials. Use a preview database if needed.
4. Push feature branch and open pull request. Review Vercel preview before merging main. Revert commit/PR or restore previous Vercel deployment if necessary.

## Verification limits
HTML and JS syntax validation are source-level checks. The production Next.js build and visual/runtime behavior need testing in a dependency-enabled environment. Public production and several project URLs were not retrievable here. No production data or settings changed.
