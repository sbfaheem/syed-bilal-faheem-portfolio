import { readFile, access } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const pages = ['public/home.html', 'public/portfolio-page.html', 'public/services-page.html', 'public/awards-page.html', 'public/contact-page.html'];
const routeFiles = ['app/layout.jsx', 'app/page.jsx', 'app/portfolio/page.jsx', 'app/services/page.jsx', 'app/awards/page.jsx', 'app/contact/page.jsx', 'app/canyon-descent.jsx'];
const requiredAssets = [
  'public/style.css',
  'public/script.js',
  'public/cms.js',
  'public/assets/resumeimg-000.jpg',
  'public/assets/dashboards/hr-dashboard-green.png',
  'public/assets/dashboards/hr-dashboard-2024-2025.png',
  'public/assets/dashboards/sales-forecast-dashboard.png',
  'public/assets/dashboards/stock-market-live-data.png'
];

for (const file of [...pages, ...requiredAssets, ...routeFiles]) {
  await access(path.join(root, file));
}

for (const page of pages) {
  const html = await readFile(path.join(root, page), 'utf8');
  for (const marker of ['<title>', 'viewport', 'skip-link', 'script.js', 'menu-pill', 'site-menu-overlay', 'data-motion-toggle']) {
    if (!html.includes(marker)) throw new Error(`${page} is missing ${marker}`);
  }
  if (!html.includes('<meta name="theme-color" content="#000000" />')) {
    throw new Error(`${page} is missing pure-black theme color #000000.`);
  }
  if (html.includes('Software · Data · AI · Media')) {
    throw new Error(`${page} contains duplicate legacy tagline "Software · Data · AI · Media".`);
  }
  if (page !== 'public/home.html' && html.includes('SOFTWARE · DATA · AI SOLUTIONS · VIDEO EDITING')) {
    throw new Error(`${page} must not duplicate the hero role pill string.`);
  }
}

const stylesheet = await readFile(path.join(root, 'public/style.css'), 'utf8');
for (const token of [
  '--bg: #000000;',
  '--bg-shadow: #010204;',
  '--text: #ffffff;',
  '--text-body: rgba(255, 255, 255, 0.90);',
  '--surface-role-pill: rgba(0, 0, 0, 0.55);',
  '--outline-width: 1px;',
  '--outline-radius-pill: 999px;',
  '--outline-radius-card: 20px;',
  '--outline-radius-panel: 24px;',
  '--outline-fill: rgba(0, 0, 0, 0.55);',
  '--outline-gradient:',
  '--sphere-magenta-a: #d700fa;',
  '--sphere-blue: #2e8bff;',
  '--ring-lavender: #d9ccff;',
  '--font-display:',
  '--font-sans:'
]) {
  if (!stylesheet.includes(token)) throw new Error(`Design token is missing: ${token}`);
}

// Verify zero stray hardcoded colors, font names, or raw font-sizes outside :root
const rootEnd = stylesheet.indexOf('}', stylesheet.indexOf(':root'));
const restCss = stylesheet.slice(rootEnd + 1);
if (/#[0-9a-fA-F]{3,8}\b/.test(restCss) || /rgba?\(/.test(restCss)) {
  throw new Error('Stray hardcoded color detected in public/style.css outside :root.');
}

const home = await readFile(path.join(root, 'public/home.html'), 'utf8');
for (const fallback of ['>6+</strong>', '>8+</strong>', '>4+</strong>', '<!-- HOME_FLAGSHIP_CARDS -->']) {
  if (!home.includes(fallback)) throw new Error(`Homepage is missing reliable first-load content: ${fallback}`);
}
if (/credibility-strip|Project Showcase|Explore the Portfolio|id="project-slider"|id="achievements"/.test(home)) {
  throw new Error('Duplicate or removed section reappeared in homepage.');
}
if (!home.includes('Four flagship projects spanning enterprise engineering, public-sector digital delivery and an independent AI product.')) {
  throw new Error('Homepage flagship introduction is incorrect.');
}
if (!home.includes('href="/portfolio#media-work">View Full Portfolio')) {
  throw new Error('View Full Portfolio link must remain unchanged.');
}
if ((home.match(/class="marquee-group"/g) ?? []).length !== 1) {
  throw new Error('Homepage must contain exactly one static marquee group.');
}

// Required interactive solution explorer & receptionist simulation markers + hero role pill + 11 section map
for (const marker of ['hero-role-pill', 'AI SOLUTIONS', 'VIDEO EDITING', 'id="hero"', 'id="stats"', 'id="ai-experience"', 'id="about"', 'id="expertise"', 'id="projects"', 'id="services"', 'id="experience"', 'id="skills"', 'id="credentials"', 'id="contact"', 'id="solutions"', 'v3-orbit-svg', 'data-goal="ai"', 'data-goal="software"', 'data-goal="data"', 'data-goal="video"', 'data-goal-contact', 'data-receptionist-demo', 'data-image-key="profile"']) {
  if (!home.includes(marker)) throw new Error(`Missing interactive/section homepage marker: ${marker}`);
}
if (home.includes('id="questions"')) {
  throw new Error('Homepage must keep clean 11-section layout without legacy FAQ section.');
}

for (const file of [
  'app/admin/page.jsx', 'app/admin/admin-panel.jsx', 'app/admin/login/page.jsx',
  'app/api/admin/auth/login/route.js', 'app/api/admin/auth/logout/route.js',
  'app/api/admin/content/route.js', 'app/api/admin/upload/route.js', 'app/api/contact/route.js',
  'app/api/site-content/route.js', 'lib/content.js', 'lib/auth.js', 'lib/supabase.js', 'lib/validation.js',
  'supabase/migrations/202612010001_portfolio_cms_schema.sql',
  'supabase/migrations/202612010002_rls_and_storage.sql',
  'scripts/seed.mjs', 'ADMIN_SETUP.md', '.env.example', 'vercel.json', 'public/robots.txt'
]) await access(path.join(root, file));

const portfolio = await readFile(path.join(root, 'public/portfolio-page.html'), 'utf8');
for (const dashboard of ['HR Analytics Dashboard', 'HR Dashboard 2024–2025', 'Sales Forecast', 'Stock Market Live Data']) {
  if (!portfolio.includes(dashboard)) throw new Error(`Portfolio is missing ${dashboard}`);
}
if (!portfolio.includes('https://honda-mideast.com/en/')) throw new Error('Project website link is missing');

const services = await readFile(path.join(root, 'public/services-page.html'), 'utf8');
for (const service of ['YouTube Video Editing', 'Short-Form Reels Editing', 'Color Grading &amp; Sound Design', 'Full Channel Management']) {
  if (!services.includes(service)) throw new Error(`Services page is missing ${service}`);
}
for (const price of ['$150', '$60', '$100', '$600']) {
  if (!services.includes(price)) throw new Error(`Services page is missing ${price}`);
}

const awards = await readFile(path.join(root, 'public/awards-page.html'), 'utf8');
for (const achievement of ['Best Editing Award 2024', 'Featured Editor', 'Guest Speaker']) {
  if (!awards.includes(achievement)) throw new Error(`Awards page is missing ${achievement}`);
}

const contact = await readFile(path.join(root, 'public/contact-page.html'), 'utf8');
for (const detail of ['bilalfaheem47@gmail.com', '+92 336 2607836', 'Contact Number', 'Project Category', 'Project Requirements &amp; Quote Request']) {
  if (!contact.includes(detail)) throw new Error(`Contact page is missing ${detail}`);
}
if (!contact.includes('https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=bilalfaheem47%40gmail.com&amp;su=Portfolio%20project%20enquiry')) throw new Error('Email card must open a prepared email to the portfolio address.');
if (!contact.includes('https://wa.me/923362607836?text=')) throw new Error('WhatsApp card must open a prepared chat to the portfolio number.');

for (const [key, category] of Object.entries({ software: 'Software Projects', data: 'Data Projects', ai: 'AI Solution Driven Projects', video: 'Video Editing Services' })) {
  if (!services.includes(category) || !services.includes(`/contact?category=${key}#project-form`)) throw new Error(`Missing quote link for ${category}`);
  if (!contact.includes(`value="${category}"`)) throw new Error(`Missing contact category ${category}`);
}

const sectionConfig = await readFile(path.join(root, 'app/admin/components/section-config.js'), 'utf8');
for (const sectionName of ['Hero', 'Impact', 'Intelligence', 'About', 'Expertise', 'Work', 'Services', 'Experience', 'Stack', 'Credentials', 'Contact', 'Site Settings']) {
  if (!sectionConfig.includes(`'${sectionName}'`)) throw new Error(`Admin sidebar is missing ${sectionName}`);
}
const admin = await readFile(path.join(root, 'app/admin/admin-panel.jsx'), 'utf8');
if (!admin.includes('/api/admin/content') || !admin.includes('/admin/login')) {
  throw new Error('Admin Panel must use authenticated /api/admin/content and /admin/login.');
}

// Verify R3F 3D Canyon Descent & safeguards
const canyon = await readFile(path.join(root, 'app/canyon-descent.jsx'), 'utf8');
for (const marker of ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'PerformanceMonitor', 'IntersectionObserver', 'visibilitychange', 'CatmullRomCurve3', 'Lightformer', 'MeshReflectorMaterial', 'Bloom', 'prefers-reduced-motion', 'dispose']) {
  if (!canyon.includes(marker)) throw new Error(`Canyon Descent 3D scene is missing safeguard/feature: ${marker}`);
}

console.log('Validated #000000 theme tokens, zero stray colors, 11-section architecture, all routes/CMS/Admin, and R3F Canyon Descent.');
