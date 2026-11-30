import { chapterGeometry, projectChapter } from './chapter-geometry.js';

// Portfolio V7.0 — Holographic 3D Chapter Motion Engine
// Multi-pass volumetric canvas rendering with dynamic metallic facet shading,
// blooming neon contours, orbiting 3D micro-particles, and reactive gyroscopic hover.
// Strict pause-offscreen IntersectionObserver, full reduced-motion & saveData safeguards.

export function initChapterMotion(root = document) {
  const stages = [...root.querySelectorAll('[data-v7-scene]')];
  if (!stages.length) return () => {};

  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 680px), (pointer: coarse)');
  const connection = navigator.connection;

  const paused = () => {
    return media.matches ||
      connection?.saveData ||
      document.body.classList.contains('modern-motion-off') ||
      document.hidden;
  };

  let raf = 0;
  let last = 0;
  let elapsed = 0;
  let dead = false;
  const cleanup = [];
  const visible = new Set();

  const listen = (el, event, fn, opts) => {
    if (!el?.addEventListener) return;
    el.addEventListener(event, fn, opts);
    cleanup.push(() => el.removeEventListener(event, fn, opts));
  };

  // Generate 3D orbiting micro-particles for each scene
  const createParticles = (count = 18) => {
    return Array.from({ length: count }, (_, i) => {
      const theta = (i * Math.PI * 2) / count + Math.random() * 0.5;
      const phi = (Math.random() - 0.5) * Math.PI * 0.8;
      const radius = 1.6 + Math.random() * 0.7;
      const speed = (0.4 + Math.random() * 0.5) * (i % 2 === 0 ? 1 : -1);
      return {
        theta,
        phi,
        radius,
        speed,
        size: Math.random() * 2.2 + 1.2,
        color: i % 3 === 0 ? '#38bdf8' : (i % 3 === 1 ? '#c084fc' : '#f472b6'),
        pulse: Math.random() * Math.PI * 2
      };
    });
  };

  const scenes = stages.map((el, i) => ({
    el,
    i,
    canvas: el.querySelector('canvas'),
    geometry: chapterGeometry(el.dataset.v7Scene),
    particles: createParticles(mobile.matches ? 12 : 20),
    x: 0, y: 0, tx: 0, ty: 0,
    w: 0, h: 0,
    ctx: null
  }));

  function size(s) {
    const r = s.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const d = Math.min(window.devicePixelRatio || 1, mobile.matches ? 1.2 : 2.0);
    const w = Math.round(r.width * d);
    const h = Math.round(r.height * d);
    if (s.canvas.width !== w || s.canvas.height !== h) {
      s.canvas.width = w;
      s.canvas.height = h;
    }
    s.w = r.width;
    s.h = r.height;
    s.ctx.setTransform(d, 0, 0, d, 0, 0);
    return true;
  }

  function draw(s) {
    if (!s.ctx) {
      try {
        s.ctx = s.canvas.getContext('2d');
      } catch {
        return false;
      }
    }
    if (!s.ctx || !size(s)) return false;

    const { ctx, w, h } = s;
    ctx.clearRect(0, 0, w, h);

    const rect = s.el.getBoundingClientRect();
    const scroll = Math.max(-1, Math.min(1, (window.innerHeight / 2 - (rect.top + rect.height / 2)) / Math.max(window.innerHeight / 2, 1)));

    // Spring interpolation for cursor interaction
    s.x += (s.tx - s.x) * 0.12;
    s.y += (s.ty - s.y) * 0.12;

    const yaw = 0.55 + elapsed * 0.35 + s.x * 0.55 + scroll * 0.28 + s.i * 0.12;
    const pitch = 0.22 + s.y * 0.38 + Math.sin(elapsed * 0.6 + s.i) * 0.08;
    const bounce = Math.sin(elapsed * 1.4 + s.i) * 4.5;

    // 1. Holographic Pedestal / Ambient Reflection Pool
    const cx = w * 0.5;
    const cy = h * 0.5 + bounce * 0.4;
    const primaryColor = s.geometry.faces[0]?.c || s.geometry.lines[0]?.c || '#38bdf8';
    const floorGrad = ctx.createRadialGradient(cx, h * 0.82, 4, cx, h * 0.82, Math.min(w * 0.45, 160));
    floorGrad.addColorStop(0, primaryColor + '38');
    floorGrad.addColorStop(0.5, primaryColor + '12');
    floorGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.82, Math.min(w * 0.45, 160), 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Project 3D Shapes & Sort by Depth
    const shapes = projectChapter(s.geometry, w, h, yaw, pitch, bounce);

    // 3. Project 3D Micro-Particles
    const scale = Math.min(w * 0.22, h * 0.34);
    const particlePoints = s.particles.map((p) => {
      const currentTheta = p.theta + elapsed * p.speed;
      const px = p.radius * Math.cos(currentTheta) * Math.cos(p.phi);
      const py = p.radius * Math.sin(p.phi);
      const pz = p.radius * Math.sin(currentTheta) * Math.cos(p.phi);

      // Rotate with scene
      const X = px * Math.cos(yaw) + pz * Math.sin(yaw);
      const Z = -px * Math.sin(yaw) + pz * Math.cos(yaw);
      const Y = py * Math.cos(pitch) - Z * Math.sin(pitch);
      const finalZ = py * Math.sin(pitch) + Z * Math.cos(pitch);

      const k = 6 / (6 - finalZ);
      const sx = cx + X * k * scale;
      const sy = cy - Y * k * scale;
      return {
        sx, sy, z: finalZ,
        size: p.size * k,
        color: p.color,
        alpha: Math.sin(elapsed * 2.5 + p.pulse) * 0.25 + 0.65
      };
    });

    // Draw background particles (behind object)
    particlePoints.filter((pt) => pt.z < 0).forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, Math.max(0.8, pt.size), 0, Math.PI * 2);
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0.1, pt.alpha * 0.5);
      ctx.fill();
    });

    // 4. Render 3D Model with Volumetric Holographic Glow
    for (const shape of shapes) {
      if (!shape.p || shape.p.length < 2) continue;
      ctx.beginPath();
      shape.p.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });

      if (shape.type === 'face') {
        ctx.closePath();
        // Dynamic holographic gradient
        const p0 = shape.p[0];
        const pLast = shape.p[shape.p.length - 1];
        const grad = ctx.createLinearGradient(p0[0], p0[1], pLast[0], pLast[1]);
        grad.addColorStop(0, shape.fill);
        grad.addColorStop(1, 'rgba(28, 16, 48, 0.88)');

        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.94;
        ctx.fill();

        // Glowing edge accent matching domain palette
        ctx.shadowColor = primaryColor;
        ctx.shadowBlur = 8;
        ctx.strokeStyle = shape.fill || '#ffffff';
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        // Glowing wireframe contour matching domain palette
        ctx.shadowColor = shape.fill || primaryColor;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = shape.fill;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    // Draw foreground particles (in front of object)
    particlePoints.filter((pt) => pt.z >= 0).forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, Math.max(1.0, pt.size * 1.2), 0, Math.PI * 2);
      ctx.fillStyle = pt.color;
      ctx.shadowColor = pt.color;
      ctx.shadowBlur = 8;
      ctx.globalAlpha = Math.min(1.0, pt.alpha * 1.2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    // 5. Subtle Holographic Shimmer Scanline
    const scanY = (cy - h * 0.35) + ((elapsed * 55 + s.i * 30) % (h * 0.7));
    const scanGrad = ctx.createLinearGradient(0, scanY - 3, 0, scanY + 3);
    scanGrad.addColorStop(0, 'transparent');
    scanGrad.addColorStop(0.5, 'rgba(192, 132, 252, 0.16)');
    scanGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = scanGrad;
    ctx.globalAlpha = 1.0;
    ctx.fillRect(0, scanY - 3, w, 6);

    ctx.globalAlpha = 1.0;
    return true;
  }

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  function tick(t) {
    raf = 0;
    if (dead || !visible.size) return;
    if (paused()) {
      for (const s of scenes) s.el.classList.remove('v7-rendered');
      return;
    }

    const minDelta = mobile.matches ? 32 : 16;
    if (!last || t - last >= minDelta) {
      elapsed += last ? Math.min(t - last, 60) / 1000 : 0;
      last = t;
      for (const s of visible) {
        if (draw(s)) s.el.classList.add('v7-rendered');
      }
    }
    raf = requestAnimationFrame(tick);
  }

  function sync() {
    if (dead) return;
    stop();
    if (paused()) {
      for (const s of scenes) s.el.classList.remove('v7-rendered');
      return;
    }
    if (visible.size) raf = requestAnimationFrame(tick);
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const s = scenes.find((x) => x.el === e.target);
        if (!s) continue;
        if (e.isIntersecting) {
          visible.add(s);
        } else {
          visible.delete(s);
          s.el.classList.remove('v7-rendered');
        }
      }
      sync();
    }, { threshold: 0.05 });

    scenes.forEach((s) => observer.observe(s.el));
    cleanup.push(() => observer.disconnect());
  }

  // Pointer interaction tracking
  for (const s of scenes) {
    listen(s.el, 'pointermove', (e) => {
      if (paused() || e.pointerType === 'touch') return;
      const r = s.el.getBoundingClientRect();
      s.tx = (e.clientX - r.left) / r.width - 0.5;
      s.ty = (e.clientY - r.top) / r.height - 0.5;
    }, { passive: true });

    listen(s.el, 'pointerleave', () => {
      s.tx = 0;
      s.ty = 0;
    });
  }

  const mutation = new MutationObserver(sync);
  mutation.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  cleanup.push(() => mutation.disconnect());

  listen(media, 'change', sync);
  listen(mobile, 'change', sync);
  listen(connection, 'change', sync);
  listen(document, 'visibilitychange', sync);

  sync();

  return () => {
    dead = true;
    stop();
    cleanup.forEach((fn) => fn());
    visible.clear();
    scenes.forEach((s) => {
      s.el.classList.remove('v7-rendered');
      if (s.canvas) {
        s.canvas.width = 1;
        s.canvas.height = 1;
      }
    });
  };
}
