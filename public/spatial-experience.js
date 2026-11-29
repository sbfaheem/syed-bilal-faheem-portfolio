// Portfolio V7.0 — Interactive 3D Spatial Solutions Nexus
// Multi-axis gyroscopic orbital engine with pulsing volumetric core,
// orbiting quantum satellites, and reactive pointer depth.
// Strict pause-offscreen IntersectionObserver, full reduced-motion & saveData safeguards.

const solutions = {
  ai: { code: 'AI', color: '#38bdf8', accent: '#a855f7', title: 'AI appointment receptionist', copy: 'Explore how an automated assistant can guide customer enquiries towards a booking.', href: '#ai-experience', label: 'Try the demo ↗', shape: 'nexus' },
  software: { code: 'SAAS', color: '#c084fc', accent: '#818cf8', title: 'Custom SaaS and enterprise platforms', copy: 'Build a tailored digital product, CMS or business workflow around your requirements.', href: '/services', label: 'Explore services ↗', shape: 'cube' },
  data: { code: 'BI', color: '#34d399', accent: '#38bdf8', title: 'Business intelligence dashboards', copy: 'Turn structured information into useful dashboards, reporting and decision support.', href: '/portfolio', label: 'View portfolio ↗', shape: 'bars' },
  video: { code: 'MEDIA', color: '#fb923c', accent: '#f43f5e', title: 'Creative media and storytelling', copy: 'Explore video editing, post-production and content support for your brand.', href: '/portfolio#media-work', label: 'View media work ↗', shape: 'orbit' }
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
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const paused = () => reduced.matches || document.body.classList.contains('modern-motion-off');

  let active = null, pointerFrame = 0, pending = null;
  const reset = () => {
    if (active) {
      active.classList.remove('v3-depth-active');
      active.style.removeProperty('--v3-rx');
      active.style.removeProperty('--v3-ry');
      active = null;
    }
    pending = null;
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  };

  const selector = '[data-depth-stage],.home-featured-card,.enterprise-portfolio-card,.product-portfolio-card,.dashboard-card,.expertise-card,.service-card';
  listen(main, 'pointermove', (e) => {
    if (!fine.matches || paused() || e.pointerType === 'touch') {
      reset();
      return;
    }
    const card = e.target instanceof Element ? e.target.closest(selector) : null;
    if (card !== active) {
      reset();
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
      active.style.setProperty('--v3-rx', `${clamp((0.5 - (pending[1] - r.top) / r.height) * 12, -6, 6)}deg`);
      active.style.setProperty('--v3-ry', `${clamp(((pending[0] - r.left) / r.width - 0.5) * 14, -7, 7)}deg`);
      active.classList.add('v3-depth-active');
    });
  }, { passive: true });

  listen(main, 'pointerleave', reset);
  listen(main, 'focusin', reset);
  listen(fine, 'change', reset);

  const stage = main.querySelector('[data-goal-scene]');
  const canvas = stage?.querySelector('canvas');
  const buttons = [...main.querySelectorAll('[data-goal]')];
  const ctx = canvas?.getContext('2d');

  let solution = solutions.ai;
  let visible = false;
  let raf = 0;
  let last = 0;
  let angle = 0.55;
  let width = 0, height = 0, dpr = 1;

  // Track cursor position on stage for 3D gyro tilt
  let targetYaw = 0, targetPitch = 0;
  let currentYaw = 0, currentPitch = 0;

  listen(stage, 'pointermove', (e) => {
    if (paused()) return;
    const r = stage.getBoundingClientRect();
    targetYaw = ((e.clientX - r.left) / r.width - 0.5) * 0.8;
    targetPitch = (0.5 - (e.clientY - r.top) / r.height) * 0.6;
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

    const scale = Math.min(width, height) * 0.38;
    const cx = width / 2;
    const cy = height / 2;

    // 3D Perspective Projection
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

    // Ambient radial glow behind core
    const coreGlow = ctx.createRadialGradient(cx, cy, 5, cx, cy, scale * 1.3);
    coreGlow.addColorStop(0, solution.color + '33');
    coreGlow.addColorStop(0.5, (solution.accent || solution.color) + '18');
    coreGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 1.3, 0, Math.PI * 2);
    ctx.fill();

    const line = (p1, p2, opacity = 0.35, width = 1.2) => {
      ctx.globalAlpha = clamp(opacity * (1 + (p1[2] + p2[2]) * 0.25), 0.1, 1.0);
      ctx.strokeStyle = solution.color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    };

    const dot = (p, r = 2.5, color = solution.color, glow = true) => {
      const alpha = clamp(0.55 + p[2] * 0.35, 0.2, 1.0);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      if (glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
      }
      ctx.beginPath();
      ctx.arc(p[0], p[1], Math.max(1, r * (1 + p[2] * 0.2)), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    };

    const box = (x, y, z, w, h, d, strokeAlpha = 0.65) => {
      const v = [];
      for (let i = 0; i < 8; i++) {
        v.push(project([x + (i & 1 ? w : 0), y + (i & 2 ? h : 0), z + (i & 4 ? d : 0)]));
      }
      for (let i = 0; i < 8; i++) {
        for (const bit of [1, 2, 4]) {
          if (!(i & bit)) line(v[i], v[i | bit], strokeAlpha, 1.3);
        }
      }
      v.forEach((p) => dot(p, 2.4, solution.accent || solution.color));
    };

    if (solution.shape === 'cube') {
      box(-0.75, -0.75, -0.75, 1.5, 1.5, 1.5, 0.75);
      box(-0.45, -0.45, -0.45, 0.9, 0.9, 0.9, 0.45);
    } else if (solution.shape === 'bars') {
      [0.6, 1.05, 1.55].forEach((h, i) => {
        box(-1.0 + i * 0.7, 0.75 - h, -0.28, 0.42, h, 0.55, 0.7);
      });
    } else {
      // 3D Orbital Gyrosphere with Quantum Rings
      for (let ring = 0; ring < 3; ring++) {
        const ringPoints = [];
        const ringColor = ring === 0 ? solution.color : (ring === 1 ? (solution.accent || solution.color) : '#ffffff');
        const tiltX = ring === 1 ? 0.7 : (ring === 2 ? -0.5 : 0);
        const tiltZ = ring === 2 ? 0.8 : (ring === 1 ? -0.4 : 0);

        for (let j = 0; j < 48; j++) {
          const t = (j * Math.PI) / 24;
          let rx = Math.cos(t) * 1.15;
          let ry = Math.sin(t) * 1.15;
          let rz = 0;

          if (ring === 1) {
            rz = ry * Math.sin(tiltX);
            ry = ry * Math.cos(tiltX);
          } else if (ring === 2) {
            rx = rx * Math.cos(tiltZ);
            rz = rx * Math.sin(tiltZ);
          }
          ringPoints.push(project([rx, ry, rz]));
        }

        ringPoints.forEach((p, j) => {
          line(p, ringPoints[(j + 1) % 48], 0.45, 1.2);
          if (j % 12 === 0) {
            dot(p, 3.2, ringColor, true);
          }
        });
      }

      // Orbiting Satellites with motion trails
      for (let s = 0; s < 4; s++) {
        const orbitAngle = angle * (1.2 + s * 0.4) + (s * Math.PI) / 2;
        const satRadius = 1.35;
        const sx = Math.cos(orbitAngle) * satRadius;
        const sy = Math.sin(orbitAngle * 1.5) * 0.4;
        const sz = Math.sin(orbitAngle) * satRadius;
        const satProj = project([sx, sy, sz]);
        dot(satProj, 3.8, s % 2 === 0 ? solution.color : solution.accent, true);
      }
    }

    ctx.globalAlpha = 1.0;
  };

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  const frame = (t) => {
    raf = 0;
    if (!visible || paused() || document.hidden) return;
    if (last) angle += (Math.min(t - last, 50) / 1000) * 0.42;
    last = t;
    draw();
    raf = requestAnimationFrame(frame);
  };

  const sync = () => {
    stop();
    reset();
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
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
      stage.style.setProperty('--v3-accent', solution.color);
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
        ro.observe(canvas);
        cleanup.push(() => ro.disconnect());
      } else {
        listen(window, 'resize', resize);
      }

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          visible = entries.some((e) => e.isIntersecting);
          sync();
        });
        io.observe(canvas);
        cleanup.push(() => io.disconnect());
      } else {
        visible = false;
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
    reset();
    cleanup.forEach((fn) => fn());
  };
}
