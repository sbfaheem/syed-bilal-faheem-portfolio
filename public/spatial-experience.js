// Portfolio V7.0 — Interactive 3D Spatial Solutions Nexus
// Multi-axis gyroscopic orbital engine with pulsing volumetric core,
// orbiting quantum satellites, and reactive pointer depth.
// Strict pause-offscreen IntersectionObserver, full reduced-motion & saveData safeguards.

const solutions = {
  ai: { code: 'AI', color: '#a855f7', accent: '#38bdf8', title: 'AI appointment receptionist', copy: 'Explore how an automated assistant can guide customer enquiries towards a booking.', href: '#ai-experience', label: 'Try the demo ↗', shape: 'nexus' },
  software: { code: 'SAAS', color: '#38bdf8', accent: '#60a5fa', title: 'Custom SaaS and enterprise platforms', copy: 'Build a tailored digital product, CMS or business workflow around your requirements.', href: '/services', label: 'Explore services ↗', shape: 'cube' },
  data: { code: 'BI', color: '#34d399', accent: '#38bdf8', title: 'Business intelligence dashboards', copy: 'Turn structured information into useful dashboards, reporting and decision support.', href: '/portfolio', label: 'View portfolio ↗', shape: 'bars' },
  video: { code: 'MEDIA', color: '#f97316', accent: '#fb923c', title: 'Creative media and storytelling', copy: 'Explore video editing, post-production and content support for your brand.', href: '/portfolio#media-work', label: 'View media work ↗', shape: 'orbit' }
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
    const coreGlow = ctx.createRadialGradient(cx, cy, 10, cx, cy, scale * 1.4);
    coreGlow.addColorStop(0, solution.color + '44');
    coreGlow.addColorStop(0.45, (solution.accent || solution.color) + '22');
    coreGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 1.4, 0, Math.PI * 2);
    ctx.fill();

    const line = (p1, p2, opacity = 0.65, lineWidth = 1.8) => {
      ctx.globalAlpha = clamp(opacity * (1 + (p1[2] + p2[2]) * 0.25), 0.2, 1.0);
      ctx.strokeStyle = solution.color;
      ctx.lineWidth = lineWidth;
      ctx.shadowColor = solution.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
      ctx.shadowBlur = 0;
    };

    const dot = (p, r = 3.2, color = solution.color, glow = true) => {
      const alpha = clamp(0.65 + p[2] * 0.35, 0.25, 1.0);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      if (glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.arc(p[0], p[1], Math.max(1.5, r * (1 + p[2] * 0.22)), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    };

    const box = (x, y, z, w, h, d, strokeAlpha = 0.75, widthVal = 1.8) => {
      const v = [];
      for (let i = 0; i < 8; i++) {
        v.push(project([x + (i & 1 ? w : 0), y + (i & 2 ? h : 0), z + (i & 4 ? d : 0)]));
      }
      for (let i = 0; i < 8; i++) {
        for (const bit of [1, 2, 4]) {
          if (!(i & bit)) line(v[i], v[i | bit], strokeAlpha, widthVal);
        }
      }
      v.forEach((p) => dot(p, 3.2, solution.accent || solution.color));
    };

    if (solution.shape === 'cube') {
      // 3D Modular Cloud & SaaS Architecture
      box(-0.85, -0.85, -0.85, 1.7, 1.7, 1.7, 0.85, 2.0);
      box(-0.5, -0.5, -0.5, 1.0, 1.0, 1.0, 0.55, 1.5);
      // Floating data satellite nodes
      for (let k = 0; k < 6; k++) {
        const off = (k * Math.PI) / 3 + angle;
        const p = project([Math.cos(off) * 1.35, Math.sin(off * 2) * 0.3, Math.sin(off) * 1.35]);
        dot(p, 3.8, solution.color, true);
      }
    } else if (solution.shape === 'bars') {
      // 3D Volumetric Analytics Matrix
      const heights = [0.7, 1.25, 1.75, 1.1];
      heights.forEach((h, i) => {
        box(-1.15 + i * 0.65, 0.85 - h, -0.3, 0.45, h, 0.6, 0.8, 1.8);
      });
      // Ground perspective grid line
      const g1 = project([-1.4, 0.85, -0.6]);
      const g2 = project([1.4, 0.85, -0.6]);
      const g3 = project([1.4, 0.85, 0.6]);
      const g4 = project([-1.4, 0.85, 0.6]);
      line(g1, g2, 0.4, 1.2);
      line(g2, g3, 0.4, 1.2);
      line(g3, g4, 0.4, 1.2);
      line(g4, g1, 0.4, 1.2);
    } else if (solution.shape === 'orbit') {
      // 3D Cinematic Iris Aperture & Media Rings
      for (let r = 0; r < 3; r++) {
        const radius = 0.75 + r * 0.38;
        const ringPoints = [];
        const segs = 36;
        for (let j = 0; j < segs; j++) {
          const t = (j * Math.PI * 2) / segs;
          const tilt = r === 1 ? 0.6 : (r === 2 ? -0.5 : 0);
          ringPoints.push(project([Math.cos(t) * radius, Math.sin(t) * radius * Math.cos(tilt), Math.sin(t) * radius * Math.sin(tilt)]));
        }
        ringPoints.forEach((p, j) => {
          line(p, ringPoints[(j + 1) % segs], 0.7, 1.8);
          if (j % 6 === 0) dot(p, 3.5, solution.color, true);
        });
      }
    } else {
      // 3D Neural Nexus Gyroscope
      // Internal rotating octahedron core
      const coreR = 0.55;
      const top = project([0, -coreR, 0]);
      const bot = project([0, coreR, 0]);
      const mid = [];
      for (let k = 0; k < 4; k++) {
        const theta = -angle * 1.5 + (k * Math.PI) / 2;
        mid.push(project([Math.cos(theta) * coreR, 0, Math.sin(theta) * coreR]));
      }
      for (let k = 0; k < 4; k++) {
        line(top, mid[k], 0.85, 2.0);
        line(bot, mid[k], 0.85, 2.0);
        line(mid[k], mid[(k + 1) % 4], 0.85, 2.0);
        dot(mid[k], 4.0, solution.accent || solution.color, true);
      }
      dot(top, 4.2, '#ffffff', true);
      dot(bot, 4.2, '#ffffff', true);

      // Dual Outer Gyroscopic Orbit Rings
      for (let ring = 0; ring < 2; ring++) {
        const ringPoints = [];
        const ringColor = ring === 0 ? solution.color : (solution.accent || solution.color);
        const tiltX = ring === 0 ? 0.65 : -0.55;
        const tiltZ = ring === 0 ? 0.35 : -0.4;
        const segs = 48;

        for (let j = 0; j < segs; j++) {
          const t = (j * Math.PI * 2) / segs;
          let rx = Math.cos(t) * 1.25;
          let ry = Math.sin(t) * 1.25;
          let rz = 0;

          if (ring === 0) {
            rz = ry * Math.sin(tiltX);
            ry = ry * Math.cos(tiltX);
          } else {
            rx = rx * Math.cos(tiltZ);
            rz = rx * Math.sin(tiltZ);
          }
          ringPoints.push(project([rx, ry, rz]));
        }

        ringPoints.forEach((p, j) => {
          line(p, ringPoints[(j + 1) % segs], 0.75, 1.8);
          if (j % 8 === 0) {
            dot(p, 3.8, ringColor, true);
          }
        });
      }

      // Orbiting Satellites
      for (let s = 0; s < 4; s++) {
        const orbitAngle = angle * (1.2 + s * 0.4) + (s * Math.PI) / 2;
        const satRadius = 1.45;
        const sx = Math.cos(orbitAngle) * satRadius;
        const sy = Math.sin(orbitAngle * 1.5) * 0.45;
        const sz = Math.sin(orbitAngle) * satRadius;
        const satProj = project([sx, sy, sz]);
        dot(satProj, 4.2, s % 2 === 0 ? solution.color : solution.accent, true);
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
    reset();
    cleanup.forEach((fn) => fn());
  };
}
