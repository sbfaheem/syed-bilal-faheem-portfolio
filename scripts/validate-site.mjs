import { readFile, access } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const pages = ['public/home.html', 'public/portfolio-page.html', 'public/services-page.html', 'public/awards-page.html', 'public/contact-page.html'];
const routeFiles = ['app/layout.jsx', 'app/page.jsx', 'app/portfolio/page.jsx', 'app/services/page.jsx', 'app/awards/page.jsx', 'app/contact/page.jsx'];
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
  for (const marker of ['<title>', 'viewport', 'skip-link', 'script.js']) {
    if (!html.includes(marker)) throw new Error(`${page} is missing ${marker}`);
  }
  if (!html.includes('<meta name="theme-color" content="#08080C" />')) throw new Error(`${page} is missing the cinematic theme color.`);
}

const stylesheet = await readFile(path.join(root, 'public/style.css'), 'utf8');
for (const token of ['--bg: #08080c;', '--surface: #111118;', '--text: #ffffff;', '--muted: #94a3b8;', '--orange: #f97316;', '--blue: #38bdf8;', '--transition-smooth: 300ms;']) {
  if (!stylesheet.includes(token)) throw new Error(`Global cinematic token is missing: ${token}`);
}

const home = await readFile(path.join(root, 'public/home.html'), 'utf8');
for (const fallback of ['>6+</strong>', '>8+</strong>', '>4+</strong>', '<!-- HOME_FLAGSHIP_CARDS -->']) {
  if (!home.includes(fallback)) throw new Error(`Homepage is missing reliable first-load content: ${fallback}`);
}
if (/Project Showcase|Explore the Portfolio|id="project-slider"/.test(home)) throw new Error('Duplicate homepage showcase must be removed.');
if (!home.includes('Four flagship projects spanning enterprise engineering, public-sector digital delivery and an independent AI product.')) throw new Error('Homepage flagship introduction is incorrect.');
if (!home.includes('href="/portfolio#media-work">View Full Portfolio')) throw new Error('View Full Portfolio link must remain unchanged.');
if (home.includes('Project highlights are loading from the portfolio.')) {
  throw new Error('Homepage still exposes the project-loading placeholder.');
}
if ((home.match(/class="marquee-group"/g) ?? []).length !== 1) {
  throw new Error('Homepage must contain exactly one static marquee group.');
}
if (!home.includes('<span class="cinematic-orange" data-cms="home.cinematicBuilds">builds</span>')) throw new Error('Hero builds accent is missing.');
if (!home.includes('<span class="cinematic-cyan" data-cms="home.cinematicAnalyzes">analyzes</span>')) throw new Error('Hero analyzes accent is missing.');
for (const interaction of ['transform:scale(1.02)', 'transform:scale(1.05)', 'transition:transform 300ms ease-in-out']) {
  if (!stylesheet.includes(interaction)) throw new Error(`Selected Work interaction is missing: ${interaction}`);
}

for (const file of [
  'app/admin/page.jsx', 'app/admin/admin-panel.jsx', 'app/api/admin/route.js',
  'app/api/site-content/route.js', 'app/api/media/[key]/route.js',
  'db/index.js', 'lib/html-page.js', '.env.example', 'vercel.json'
]) await access(path.join(root, file));

const portfolio = await readFile(path.join(root, 'public/portfolio-page.html'), 'utf8');
for (const dashboard of ['HR Analytics Dashboard', 'HR Dashboard 2024–2025', 'Sales Forecast', 'Stock Market Live Data']) {
  if (!portfolio.includes(dashboard)) throw new Error(`Portfolio is missing ${dashboard}`);
}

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

const admin = await readFile(path.join(root, 'app/admin/admin-panel.jsx'), 'utf8');
for (const capability of ['Page Text', 'Services', 'Awards', 'Portfolio', 'Contact & Social', 'Images', 'Themes', 'Security', 'Admin@123']) {
  if (!admin.includes(capability)) throw new Error(`Admin Panel is missing ${capability}`);
}

console.log('Validated all pages, CMS routes, Admin Panel, services, achievements, contact details, pricing and portfolio assets.');

// V3 source contract: all goal controls and simulation content remain present.
for (const marker of ['id="solutions"','data-depth-stage','data-orbit-canvas','data-goal="ai"','data-goal="software"','data-goal="data"','data-goal="video"','data-goal-contact','data-receptionist-demo']) {
  if (!home.includes(marker)) throw new Error(`Missing V3 marker: ${marker}`);
}
const spatial = await readFile(path.join(root, 'public/spatial-experience.js'), 'utf8');
const scroll = await readFile(path.join(root, 'public/scroll-effects.js'), 'utf8');
for (const marker of ['prefers-reduced-motion','IntersectionObserver','visibilitychange','cancelAnimationFrame','getContext']) {
  if (!spatial.includes(marker)) throw new Error(`Missing V3 motion safeguard: ${marker}`);
}
if (!scroll.includes('destroySpatial()')) throw new Error('V3 route cleanup is missing');
console.log('Validated V3 solution explorer and motion safeguards (source checks only).');

// V4 source contract. These are static checks, not browser/runtime assertions.
for (const path of ['public/assets/visuals/violet-orb.svg','public/assets/visuals/expense-concept.svg','public/assets/visuals/prayer-concept.svg','public/violet-experience.js']) await access(path);
for (const marker of ['data-hero-video','v4-orb-poster','id="questions"','data-image-key="profile"']) if(!home.includes(marker)) throw new Error(`Missing V4 marker: ${marker}`);
const violet = await readFile('public/violet-experience.js','utf8');
for (const marker of ['prefers-reduced-motion','IntersectionObserver','cancelAnimationFrame','visibilitychange','portfolio:cms-ready','v4-motion-preview']) if(!violet.includes(marker)) throw new Error(`Missing V4 safeguard: ${marker}`);
if(!scroll.includes('destroyViolet()')) throw new Error('V4 route cleanup is missing');
if(!portfolio.includes('https://honda-mideast.com/en/')) throw new Error('Project website link is missing');
console.log('Validated V4 original artwork, project links and motion safeguards (source checks only).');

// V5 media and motion source contract (runtime tests still required).
for (const asset of ['hero-energy.mp4','hero-energy.webm','hero-energy-poster.webp']) await access(path.join(root,'public/assets/visuals',asset));
const heroVideo = await readFile('public/hero-video.js','utf8');
for (const marker of ['prefers-reduced-motion','IntersectionObserver','visibilitychange','saveData','modern-motion-off','video.pause()','video.play()']) if (!heroVideo.includes(marker)) throw new Error(`Missing hero video safeguard: ${marker}`);
if (!scroll.includes('destroyHeroVideo()')) throw new Error('Hero video cleanup is missing');
console.log('Validated V5 hero video assets and motion safeguards (source checks only).');
const immersive = await readFile('public/immersive-hero.js','utf8');
for(const marker of ['data-immersive-hero','webgl','uScroll','uPointer','prefers-reduced-motion','IntersectionObserver','cancelAnimationFrame','webglcontextlost','saveData']) if(!immersive.includes(marker)) throw new Error(`Missing V6 scene contract: ${marker}`);
if(!home.includes('data-immersive-hero')||!scroll.includes('destroyImmersiveHero()')) throw new Error('V6 hero integration missing');
console.log('Validated V6 spatial hero source and fallback safeguards (static checks only).');

// V7: verify that each public page section and footer has a scene or V6 hero.
const chapters=JSON.parse(await readFile(path.join(root,'scripts/v7-chapters.json'),'utf8'));
const {chapterGeometry,projectChapter}=await import('../public/chapter-geometry.js');
let total=0;
for(const [file,kinds] of Object.entries(chapters)){
  const markup=await readFile(path.join(root,'public',file),'utf8');
  const scenes=[...markup.matchAll(/data-v7-scene="([^"]+)"/g)].map(m=>m[1]);
  if(JSON.stringify(scenes)!==JSON.stringify(kinds))throw new Error(`V7 chapter manifest mismatch: ${file}`);
  const sectionCount=[...markup.matchAll(/<section\b/g)].length;
  const existingHero=file==='home.html'?1:0;
  if(scenes.length!==sectionCount+1-existingHero)throw new Error(`V7 incomplete section coverage: ${file}`);
  total+=scenes.length;
  for(const kind of new Set(kinds)){
    await access(path.join(root,'public/assets/chapters',`${kind}.svg`));
    const geometry=chapterGeometry(kind);
    for(let yaw=0;yaw<Math.PI*2;yaw+=Math.PI/4){
      const shapes=projectChapter(geometry,440,150,yaw,.27);
      if(!shapes.length||shapes.some(s=>s.p.some(p=>p.some(n=>!Number.isFinite(n)))))throw new Error(`Invalid V7 geometry: ${kind}`);
    }
  }
}
const chapterMotion=await readFile(path.join(root,'public/chapter-motion.js'),'utf8');
for(const marker of ['IntersectionObserver','prefers-reduced-motion','modern-motion-off','visibilitychange','cancelAnimationFrame','saveData','pointermove'])if(!chapterMotion.includes(marker))throw new Error(`Missing V7 safeguard: ${marker}`);
if(!scroll.includes('destroyChapterMotion()'))throw new Error('V7 route cleanup is missing');
console.log(`Validated ${total} V7 chapter/footers and the existing V6 hero, posters, geometry and motion source safeguards.`);
