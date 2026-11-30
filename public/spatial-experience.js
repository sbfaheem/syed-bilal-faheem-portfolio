// Interactive Solution Explorer & Subtle Project Card 3D Hover Tilt
// Monochrome silver wireframe stage (keeps iridescent accent strictly on 3D sphere, ring, focus, & primary CTA)
// Strict pause-offscreen IntersectionObserver, full reduced-motion & pointer-fine safeguards.

const MONO_BRIGHT = 'rgba(255, 255, 255, 0.86)';
const MONO_DIM = 'rgba(255, 255, 255, 0.32)';

const solutions = {
  ai: { code: 'AI', title: 'AI appointment receptionist', copy: 'Explore how an automated assistant can guide customer enquiries towards a booking.', href: '#receptionist-console', label: 'Try the demo ↗', shape: 'nexus' },
  software: { code: 'SAAS', title: 'Custom SaaS and enterprise platforms', copy: 'Build a tailored digital product, CMS or business workflow around your requirements.', href: '/services', label: 'Explore services ↗', shape: 'cube' },
  data: { code: 'BI', title: 'Business intelligence dashboards', copy: 'Turn structured information into useful dashboards, reporting and decision support.', href: '/portfolio', label: 'View portfolio ↗', shape: 'bars' },
  video: { code: 'MEDIA', title: 'Creative media and storytelling', copy: 'Explore video editing, post-production and content support for your brand.', href: '/portfolio#media-work', label: 'View media work ↗', shape: 'orbit' }
};

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export function initSpatialExperience(main) {
  if (!main) return () => {};
  const cleanup = [];
  const listen = (el, event, fn, opts) => {
    if (!el) return;
    el.addEventListener(event, fn, opts);
    cleanup.push(() => el.removeEventListener(event, fn, opts));
  };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const paused = () => reduced.matches || document.body.classList.contains('modern-motion-off');

  // Subtle 3D tilt on project cards (desktop pointer-fine only)
  let active = null;
  let pointerFrame = 0;
  let pending = null;

  const resetTilt = () => {
    if (active) {
      active.style.transform = '';
      active = null;
    }
    pending = null;
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  };

  const cardSelector = '.home-featured-card, .project-card, .media-project-card';
  listen(main, 'pointermove', (e) => {
    if (!fine.matches || paused() || e.pointerType === 'touch') {
      resetTilt();
      return;
    }
    const card = e.target instanceof Element ? e.target.closest(cardSelector) : null;
    if (card !== active) {
      resetTilt();
      active = card;
    }
    if (!card) return;
    pending = [e.clientX, e.clientY];
    if (pointerFrame) return;

    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!active || !pending || paused()) return;
      const r = active.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const rx = clamp((0.5 - (pending[1] - r.top) / r.height) * 8, -4, 4);
      const ry = clamp(((pending[0] - r.left) / r.width - 0.5) * 8, -4, 4);
      active.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
    });
  }, { passive: true });

  listen(main, 'pointerleave', resetTilt);
  listen(main, 'focusin', resetTilt);
  listen(fine, 'change', resetTilt);

  const stage = main.querySelector('[data-goal-scene]');
  const canvas = stage?.querySelector('canvas[data-orbit-canvas]');
  const buttons = [...main.querySelectorAll('[data-goal]')];
  const ctx = canvas?.getContext('2d');

  let solution = solutions.ai;
  let visible = false;
  let raf = 0;
  let last = 0;
  let angle = 0.55;
  let width = 0;
  let height = 0;

  let targetYaw = 0;
  let targetPitch = 0;
  let currentYaw = 0;
  let currentPitch = 0;

  listen(stage, 'pointermove', (e) => {
    if (paused() || !fine.matches) return;
    const r = stage.getBoundingClientRect();
    targetYaw = ((e.clientX - r.left) / r.width - 0.5) * 0.65;
    targetPitch = (0.5 - (e.clientY - r.top) / r.height) * 0.5;
  }, { passive: true });

  listen(stage, 'pointerleave', () => {
    targetYaw = 0;
    targetPitch = 0;
  });

  const draw = () => {
    if (!ctx || !width || !height) return;
    ctx.clearRect(0, 0, width, height);

    currentYaw += (targetYaw - currentYaw) * 0.1;
    currentPitch += (targetPitch - currentPitch) * 0.1;

    const scale = Math.min(width, height) * 0.34;
    const cx = width / 2;
    const cy = height / 2;
    const a = angle + currentYaw;
    const b = 0.45 + currentPitch;

    const project = ([x, y, z]) => {
      const X = x * Math.cos(a) + z * Math.sin(a);
      const Z = -x * Math.sin(a) + z * Math.cos(a);
      const Y = y * Math.cos(b) - Z * Math.sin(b);
      const finalZ = y * Math.sin(b) + Z * Math.cos(b);
      const k = 4.2 / (4.2 - finalZ);
      return [cx + X * k * scale, cy + Y * k * scale, finalZ];
    };

    const line = (p1, p2, opacity = 0.55, lineWidth = 1.2) => {
      ctx.globalAlpha = clamp(opacity * (1 + (p1[2] + p2[2]) * 0.2), 0.16, 0.9);
      ctx.strokeStyle = MONO_BRIGHT;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    };

    const dot = (p, r = 2.4) => {
      ctx.globalAlpha = clamp(0.6 + p[2] * 0.3, 0.25, 0.95);
      ctx.fillStyle = MONO_BRIGHT;
      ctx.beginPath();
      ctx.arc(p[0], p[1], Math.max(1.2, r * (1 + p[2] * 0.18)), 0, Math.PI * 2);
      ctx.fill();
    };

    const box = (x, y, z, w, h, d, strokeAlpha = 0.6) => {
      const v = [];
      for (let i = 0; i < 8; i++) {
        v.push(project([x + (i & 1 ? w : 0), y + (i & 2 ? h : 0), z + (i & 4 ? d : 0)]));
      }
      for (let i = 0; i < 8; i++) {
        for (const bit of [1, 2, 4]) {
          if (!(i & bit)) line(v[i], v[i | bit], strokeAlpha, 1.2);
        }
      }
      v.forEach((p) => dot(p, 2.2));
    };

    if (solution.shape === 'cube') {
      box(-0.75, -0.75, -0.75, 1.5, 1.5, 1.5, 0.65);
      box(-0.4, -0.4, -0.4, 0.8, 0.8, 0.8, 0.4);
    } else if (solution.shape === 'bars') {
      const heights = [0.65, 1.15, 1.6, 0.95];
      heights.forEach((h, i) => {
        box(-1.05 + i * 0.6, 0.8 - h, -0.25, 0.4, h, 0.5, 0.6);
      });
    } else if (solution.shape === 'orbit') {
      for (let r = 0; r < 2; r++) {
        const radius = 0.75 + r * 0.38;
        const pts = [];
        const segs = 32;
        for (let j = 0; j < segs; j++) {
          const t = (j * Math.PI * 2) / segs;
          const tilt = r === 1 ? 0.6 : 0;
          pts.push(project([Math.cos(t) * radius, Math.sin(t) * radius * Math.cos(tilt), Math.sin(t) * radius * Math.sin(tilt)]));
        }
        pts.forEach((p, j) => {
          line(p, pts[(j + 1) % segs], 0.55, 1.2);
          if (j % 8 === 0) dot(p, 2.6);
        });
      }
    } else {
      const coreR = 0.55;
      const top = project([0, -coreR, 0]);
      const bot = project([0, coreR, 0]);
      const mid = [];
      for (let k = 0; k < 4; k++) {
        const theta = -angle * 1.4 + (k * Math.PI) / 2;
        mid.push(project([Math.cos(theta) * coreR, 0, Math.sin(theta) * coreR]));
      }
      for (let k = 0; k < 4; k++) {
        line(top, mid[k], 0.75, 1.3);
        line(bot, mid[k], 0.75, 1.3);
        line(mid[k], mid[(k + 1) % 4], 0.75, 1.3);
        dot(mid[k], 2.8);
      }
      dot(top, 3.0);
      dot(bot, 3.0);

      const segs = 36;
      const ringPts = [];
      for (let j = 0; j < segs; j++) {
        const t = (j * Math.PI * 2) / segs;
        ringPts.push(project([Math.cos(t) * 1.15, Math.sin(t) * 1.15 * Math.cos(0.65), Math.sin(t) * 1.15 * Math.sin(0.65)]));
      }
      ringPts.forEach((p, j) => line(p, ringPts[(j + 1) % segs], 0.45, 1.1));
    }

    ctx.globalAlpha = 1.0;
    ctx.strokeStyle = MONO_DIM;
  };

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  const frame = (t) => {
    raf = 0;
    if (!visible || paused() || document.hidden) return;
    if (last) angle += (Math.min(t - last, 50) / 1000) * 0.4;
    last = t;
    draw();
    raf = requestAnimationFrame(frame);
  };

  const sync = () => {
    stop();
    resetTilt();
    draw();
    if (ctx && visible && !paused() && !document.hidden) {
      raf = requestAnimationFrame(frame);
    }
  };

  const resize = () => {
    if (!ctx) return;
    const r = canvas.getBoundingClientRect();
    width = r.width;
    height = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  if (stage && buttons.length) {
    const select = (key) => {
      solution = solutions[key];
      if (!solution) return;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.goal === key)));
      stage.querySelector('.v3-scene-core').textContent = solution.code;
      stage.querySelector('[data-goal-title]').textContent = solution.title;
      stage.querySelector('[data-goal-copy]').textContent = solution.copy;
      const a = stage.querySelector('[data-goal-explore]');
      a.href = solution.href;
      a.textContent = solution.label;
      stage.querySelector('[data-goal-contact]').href = `/contact?category=${key}#project-form`;
      draw();
    };

    buttons.forEach((b) => listen(b, 'click', () => select(b.dataset.goal)));
    select('ai');

    if (ctx) {
      resize();
      if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(resize);
        ro.observe(stage);
        cleanup.push(() => ro.disconnect());
      } else {
        listen(window, 'resize', resize);
      }

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          visible = entries.some((e) => e.isIntersecting);
          sync();
        });
        io.observe(stage);
        cleanup.push(() => io.disconnect());
      } else {
        visible = true;
        draw();
      }
    }
  }

  const observer = new MutationObserver(sync);
  observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  cleanup.push(() => observer.disconnect());

  listen(reduced, 'change', sync);
  listen(document, 'visibilitychange', sync);

  return () => {
    stop();
    resetTilt();
    cleanup.forEach((fn) => fn());
  };
}
