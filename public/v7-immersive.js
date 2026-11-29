// Portfolio V7.0 — Awwwards-Inspired Immersive 3D Engine
// High-performance WebGL / 2D Canvas scenes, 3D gyroscopic perspective card tilts,
// neural synaptic networks, and responsive visual environments.
// Zero third-party dependencies, pause-offscreen IntersectionObservers, full reduced-motion support.

export function initV7Immersive() {
  const isReducedMotion = () => {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.body.classList.contains('modern-motion-off');
  };

  const isPointerFine = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const cleanups = [];
  const observers = [];
  const frames = new Set();

  function safeRaf(callback) {
    let id;
    const loop = (time) => {
      frames.delete(id);
      callback(time);
      id = requestAnimationFrame(loop);
      frames.add(id);
    };
    id = requestAnimationFrame(loop);
    frames.add(id);
    return () => {
      cancelAnimationFrame(id);
      frames.delete(id);
    };
  }

  // Pointer state tracker
  const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2, targetX: 0, targetY: 0 };
  const onPointerMove = (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  cleanups.push(() => window.removeEventListener('pointermove', onPointerMove));

  // ==========================================
  // SCENE 1 & 2: HERO 3D PARTICLE SPHERE & REFLECTIVE GROUND
  // ==========================================
  const heroCanvas = document.getElementById('v7-hero-canvas');
  if (heroCanvas) {
    const ctx = heroCanvas.getContext('2d');
    let width = 0, height = 0;
    let isVisible = false;

    // 3D Particles on Sphere
    const particleCount = window.innerWidth < 768 ? 160 : 320;
    const particles = [];
    const sphereRadius = 140;

    for (let i = 0; i < particleCount; i++) {
      const phi = Math.acos(1 - 2 * (i + 0.5) / particleCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * (i + 0.5);
      particles.push({
        origX: sphereRadius * Math.sin(phi) * Math.cos(theta),
        origY: sphereRadius * Math.sin(phi) * Math.sin(theta),
        origZ: sphereRadius * Math.cos(phi),
        x: 0, y: 0, z: 0,
        size: Math.random() * 2 + 1.2,
        pulseOffset: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.4 ? 275 : 195 // Electric violet (275) & cyber cyan (195)
      });
    }

    let rotX = 0.2;
    let rotY = 0;
    let targetRotX = 0.2;
    let targetRotY = 0;

    const resize = () => {
      const rect = heroCanvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width || window.innerWidth;
      height = rect.height || 600;
      heroCanvas.width = width * dpr;
      heroCanvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });
    cleanups.push(() => window.removeEventListener('resize', resize));

    const obs = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
    }, { threshold: 0.05 });
    obs.observe(heroCanvas);
    observers.push(obs);

    const stopHeroLoop = safeRaf((time) => {
      if (!isVisible || isReducedMotion()) return;

      ctx.clearRect(0, 0, width, height);

      const cx = width > 900 ? width * 0.72 : width * 0.5;
      const cy = height * 0.48;

      targetRotY += 0.005;
      targetRotX = 0.2 + mouse.targetY * 0.35;
      targetRotY += mouse.targetX * 0.015;

      rotX += (targetRotX - rotX) * 0.05;
      rotY += (targetRotY - rotY) * 0.05;

      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);

      // --- Draw Reflective Ground Plane Grid ---
      const groundY = height * 0.82;
      const fov = 380;
      ctx.save();
      ctx.lineWidth = 0.8;

      // Horizon glow
      const horizonGrad = ctx.createRadialGradient(cx, groundY, 10, cx, groundY, width * 0.6);
      horizonGrad.addColorStop(0, 'rgba(168, 85, 247, 0.22)');
      horizonGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
      horizonGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = horizonGrad;
      ctx.fillRect(0, groundY - 40, width, 120);

      // Perspective grid lines
      const gridCount = 14;
      for (let i = -gridCount; i <= gridCount; i++) {
        const xOffset = i * 36;
        const startX = cx + xOffset * 0.15;
        const endX = cx + xOffset * 3.8;
        ctx.strokeStyle = `rgba(168, 85, 247, ${Math.max(0.04, 0.18 - Math.abs(i) * 0.012)})`;
        ctx.beginPath();
        ctx.moveTo(startX, groundY);
        ctx.lineTo(endX, height);
        ctx.stroke();
      }

      // Transverse lines with forward pulse wave
      const pulse = (time * 0.04) % 40;
      for (let z = 0; z < 5; z++) {
        const lineY = groundY + Math.pow((z * 30 + pulse) / 160, 1.8) * (height - groundY);
        if (lineY <= height) {
          const alpha = ((lineY - groundY) / (height - groundY)) * 0.25;
          ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(0, lineY);
          ctx.lineTo(width, lineY);
          ctx.stroke();
        }
      }
      ctx.restore();

      // --- Draw Glossy 3D Particle Sphere ---
      const transformed = [];
      const t = time * 0.002;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        // Harmonic noise breathing
        const rNoise = 1 + Math.sin(t * 2 + p.pulseOffset) * 0.06;
        const ox = p.origX * rNoise;
        const oy = p.origY * rNoise;
        const oz = p.origZ * rNoise;

        // Rotation around Y
        const x1 = ox * cosY + oz * sinY;
        const z1 = -ox * sinY + oz * cosY;

        // Rotation around X
        const y2 = oy * cosX - z1 * sinX;
        const z2 = oy * sinX + z1 * cosX;

        const scale = fov / (fov + z2);
        transformed.push({
          x: cx + x1 * scale,
          y: cy + y2 * scale,
          z: z2,
          scale,
          size: p.size * scale,
          hue: p.hue
        });
      }

      // Depth sort
      transformed.sort((a, b) => b.z - a.z);

      // Render vertices
      for (let i = 0; i < transformed.length; i++) {
        const pt = transformed[i];
        const alpha = Math.max(0.12, Math.min(0.95, (pt.z + sphereRadius) / (sphereRadius * 2)));
        
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(0.8, pt.size), 0, Math.PI * 2);
        
        if (pt.hue === 275) {
          ctx.fillStyle = `rgba(192, 132, 252, ${alpha})`;
          ctx.shadowColor = 'rgba(168, 85, 247, 0.6)';
        } else {
          ctx.fillStyle = `rgba(125, 211, 252, ${alpha})`;
          ctx.shadowColor = 'rgba(56, 189, 248, 0.6)';
        }
        ctx.shadowBlur = pt.size * 2.5;
        ctx.fill();
      }

      // Connecting filaments between close foreground particles
      ctx.shadowBlur = 0;
      ctx.lineWidth = 0.6;
      for (let i = 0; i < transformed.length; i += 2) {
        if (transformed[i].z < 0) continue;
        for (let j = i + 1; j < Math.min(i + 8, transformed.length); j++) {
          const dx = transformed[i].x - transformed[j].x;
          const dy = transformed[i].y - transformed[j].y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 1600) {
            const filamentAlpha = (1 - Math.sqrt(distSq) / 40) * 0.35;
            ctx.strokeStyle = `rgba(168, 85, 247, ${filamentAlpha})`;
            ctx.beginPath();
            ctx.moveTo(transformed[i].x, transformed[i].y);
            ctx.lineTo(transformed[j].x, transformed[j].y);
            ctx.stroke();
          }
        }
      }
    });
    cleanups.push(stopHeroLoop);
  }

  // ==========================================
  // SCENE 5: AI NEURAL NETWORK CONSTELLATION
  // ==========================================
  const neuralCanvas = document.getElementById('v7-neural-canvas');
  if (neuralCanvas) {
    const nCtx = neuralCanvas.getContext('2d');
    let nWidth = 0, nHeight = 0;
    let nVisible = false;

    const nodeCount = window.innerWidth < 768 ? 24 : 45;
    const nodes = [];
    const signals = [];

    const nResize = () => {
      const rect = neuralCanvas.parentElement?.getBoundingClientRect() || neuralCanvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      nWidth = rect.width || 800;
      nHeight = rect.height || 500;
      neuralCanvas.width = nWidth * dpr;
      neuralCanvas.height = nHeight * dpr;
      nCtx.scale(dpr, dpr);
    };
    nResize();
    window.addEventListener('resize', nResize, { passive: true });
    cleanups.push(() => window.removeEventListener('resize', nResize));

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * nWidth,
        y: Math.random() * nHeight,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        radius: Math.random() * 2.2 + 1.2,
        baseX: 0, baseY: 0
      });
    }

    const nObs = new IntersectionObserver(([entry]) => {
      nVisible = entry.isIntersecting;
    }, { threshold: 0.05 });
    nObs.observe(neuralCanvas);
    observers.push(nObs);

    // Function to trigger a synaptic flash when demo options are clicked
    window.__triggerV7NeuralPulse = (x, y) => {
      for (let i = 0; i < 6; i++) {
        signals.push({
          fromNode: Math.floor(Math.random() * nodes.length),
          toNode: Math.floor(Math.random() * nodes.length),
          progress: 0,
          speed: 0.04 + Math.random() * 0.03
        });
      }
    };

    const stopNeuralLoop = safeRaf((time) => {
      if (!nVisible || isReducedMotion()) return;

      nCtx.clearRect(0, 0, nWidth, nHeight);

      // Randomly spawn synaptic signals
      if (Math.random() < 0.06 && signals.length < 12) {
        signals.push({
          fromNode: Math.floor(Math.random() * nodes.length),
          toNode: Math.floor(Math.random() * nodes.length),
          progress: 0,
          speed: 0.02 + Math.random() * 0.025
        });
      }

      // Update and draw nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < 10 || n.x > nWidth - 10) n.vx *= -1;
        if (n.y < 10 || n.y > nHeight - 10) n.vy *= -1;

        nCtx.beginPath();
        nCtx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        nCtx.fillStyle = 'rgba(192, 132, 252, 0.75)';
        nCtx.shadowColor = 'rgba(168, 85, 247, 0.8)';
        nCtx.shadowBlur = 8;
        nCtx.fill();
      }

      // Draw connections
      nCtx.shadowBlur = 0;
      const maxDist = 110;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.32;
            nCtx.strokeStyle = `rgba(168, 85, 247, ${alpha})`;
            nCtx.lineWidth = 0.7;
            nCtx.beginPath();
            nCtx.moveTo(nodes[i].x, nodes[i].y);
            nCtx.lineTo(nodes[j].x, nodes[j].y);
            nCtx.stroke();
          }
        }
      }

      // Draw active synaptic pulses
      for (let i = signals.length - 1; i >= 0; i--) {
        const s = signals[i];
        s.progress += s.speed;
        if (s.progress >= 1) {
          signals.splice(i, 1);
          continue;
        }
        const n1 = nodes[s.fromNode];
        const n2 = nodes[s.toNode];
        const px = n1.x + (n2.x - n1.x) * s.progress;
        const py = n1.y + (n2.y - n1.y) * s.progress;

        nCtx.beginPath();
        nCtx.arc(px, py, 2.5, 0, Math.PI * 2);
        nCtx.fillStyle = '#38bdf8';
        nCtx.shadowColor = '#38bdf8';
        nCtx.shadowBlur = 10;
        nCtx.fill();
        nCtx.shadowBlur = 0;
      }
    });
    cleanups.push(stopNeuralLoop);
  }

  // ==========================================
  // SCENE 6, 9, 10, 13, 14: 3D GYROSCOPIC PERSPECTIVE CARD TILT
  // ==========================================
  if (isPointerFine()) {
    const tiltCards = document.querySelectorAll(
      '.portrait-card, .expertise-card, .scope-card, .home-featured-card, ' +
      '.project-card, .dashboard-card, .media-project-card, .credential-card, ' +
      '.achievement-card, .contact-detail-card, .v7-arch-card, .v7-faq-card, ' +
      '.service-card, .stat-card, .tech-group, .portfolio-hero-panel, .next-console'
    );

    tiltCards.forEach((card) => {
      card.classList.add('v7-3d-card');
      
      const onMove = (e) => {
        if (isReducedMotion()) return;
        const rect = card.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        
        const tiltX = -ny * 12; // degrees
        const tiltY = nx * 12;

        card.style.transform = `perspective(1000px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translateZ(8px)`;
        card.style.setProperty('--v7-glare-x', `${((nx + 0.5) * 100).toFixed(1)}%`);
        card.style.setProperty('--v7-glare-y', `${((ny + 0.5) * 100).toFixed(1)}%`);
      };

      const onLeave = () => {
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0)';
      };

      card.addEventListener('pointermove', onMove, { passive: true });
      card.addEventListener('pointerleave', onLeave, { passive: true });

      cleanups.push(() => {
        card.removeEventListener('pointermove', onMove);
        card.removeEventListener('pointerleave', onLeave);
      });
    });
  }

  // ==========================================
  // SCENE 11: CAREER TRAJECTORY SCROLL LIGHT
  // ==========================================
  const experienceList = document.querySelector('.experience-timeline') || document.querySelector('.experience-list');
  if (experienceList) {
    const trajectoryBeam = document.createElement('div');
    trajectoryBeam.className = 'v7-trajectory-beam';
    trajectoryBeam.setAttribute('aria-hidden', 'true');
    experienceList.prepend(trajectoryBeam);

    const onScrollExp = () => {
      if (isReducedMotion()) return;
      const rect = experienceList.getBoundingClientRect();
      const windowH = window.innerHeight;
      const progress = Math.max(0, Math.min(1, (windowH * 0.7 - rect.top) / rect.height));
      trajectoryBeam.style.transform = `scaleY(${progress})`;
    };
    window.addEventListener('scroll', onScrollExp, { passive: true });
    cleanups.push(() => {
      window.removeEventListener('scroll', onScrollExp);
      trajectoryBeam.remove();
    });
    onScrollExp();
  }

  // ==========================================
  // SCENE 17: DIMENSIONAL FAQ ACCORDION LOGIC
  // ==========================================
  const faqItems = document.querySelectorAll('.v7-faq-card');
  faqItems.forEach((faq) => {
    const summary = faq.querySelector('.v7-faq-trigger');
    const answer = faq.querySelector('.v7-faq-answer');
    if (!summary || !answer) return;

    const toggleFaq = () => {
      const isOpen = faq.classList.contains('is-open');
      // Close other accordions
      faqItems.forEach(item => {
        if (item !== faq) {
          item.classList.remove('is-open');
          const trg = item.querySelector('.v7-faq-trigger');
          if (trg) trg.setAttribute('aria-expanded', 'false');
        }
      });
      faq.classList.toggle('is-open', !isOpen);
      summary.setAttribute('aria-expanded', String(!isOpen));
    };

    summary.addEventListener('click', toggleFaq);
    cleanups.push(() => summary.removeEventListener('click', toggleFaq));
  });

  // ==========================================
  // SCENE 19 & 20: AMBIENT SPACE CONSTELLATION CANVAS
  // ==========================================
  const ambientCanvas = document.getElementById('v7-ambient-canvas');
  if (ambientCanvas) {
    const aCtx = ambientCanvas.getContext('2d');
    let aW = 0, aH = 0;
    let aVisible = true;

    const starCount = window.innerWidth < 768 ? 35 : 75;
    const stars = [];

    const aResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      aW = window.innerWidth;
      aH = window.innerHeight;
      ambientCanvas.width = aW * dpr;
      ambientCanvas.height = aH * dpr;
      aCtx.scale(dpr, dpr);
    };
    aResize();
    window.addEventListener('resize', aResize, { passive: true });
    cleanups.push(() => window.removeEventListener('resize', aResize));

    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * aW,
        y: Math.random() * aH,
        radius: Math.random() * 1.5 + 0.4,
        alpha: Math.random() * 0.6 + 0.2,
        speed: Math.random() * 0.15 + 0.05,
        offset: Math.random() * Math.PI * 2
      });
    }

    const stopAmbient = safeRaf((time) => {
      if (!aVisible || isReducedMotion()) return;

      aCtx.clearRect(0, 0, aW, aH);

      const parallaxX = mouse.targetX * 15;
      const parallaxY = mouse.targetY * 15;

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.y -= s.speed;
        if (s.y < 0) s.y = aH;

        const pulse = Math.sin(time * 0.002 + s.offset) * 0.25;
        const drawAlpha = Math.max(0.1, s.alpha + pulse);

        aCtx.beginPath();
        aCtx.arc(s.x + parallaxX * 0.3, s.y + parallaxY * 0.3, s.radius, 0, Math.PI * 2);
        aCtx.fillStyle = `rgba(168, 85, 247, ${drawAlpha})`;
        aCtx.fill();
      }
    });
    cleanups.push(stopAmbient);
  }

  // Hook into receptionist choices to trigger neural burst
  const receptionistChoices = document.querySelector('.next-choices');
  if (receptionistChoices) {
    const onChoiceClick = (e) => {
      if (e.target.tagName === 'BUTTON' && window.__triggerV7NeuralPulse) {
        window.__triggerV7NeuralPulse();
      }
    };
    receptionistChoices.addEventListener('click', onChoiceClick, { passive: true });
    cleanups.push(() => receptionistChoices.removeEventListener('click', onChoiceClick));
  }

  return () => {
    cleanups.forEach(fn => fn());
    observers.forEach(o => o.disconnect());
    frames.forEach(cancelAnimationFrame);
    frames.clear();
  };
}
