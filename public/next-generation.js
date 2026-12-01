// Progressive enhancements: Round Motion Toggle, AI Appointment Receptionist Demo,
// Tech Stack Filters, Counters, and Monochrome Voice Visualizer.

const defaultIndustries = {
  healthcare: { name: 'hospital', services: ['General consultation', 'Follow-up visit'] },
  dental: { name: 'dental clinic', services: ['Dental check-up', 'Teeth cleaning'] },
  aesthetic: { name: 'aesthetic clinic', services: ['Skin consultation', 'Treatment consultation'] },
  roofing: { name: 'roofing company', services: ['Roof inspection', 'Repair estimate'] }
};

export function initNextGeneration(header) {
  const main = document.querySelector('main');
  if (!main || !header) return () => {};
  const removers = [];
  const observers = [];
  const countFrames = new Set();

  const listen = (target, event, fn, options) => {
    target?.addEventListener(event, fn, options);
    removers.push(() => target?.removeEventListener(event, fn, options));
  };

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const readPause = () => {
    try { return localStorage.getItem('portfolio-motion-paused') === 'true'; } catch { return false; }
  };
  let paused = readPause();
  const noMotion = () => paused || motion.matches;

  const toggle = header.querySelector('[data-motion-toggle]');
  const applyMotion = () => {
    document.body.classList.toggle('modern-motion-off', noMotion());
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(noMotion()));
      toggle.setAttribute(
        'aria-label',
        motion.matches
          ? '3D motion reduced by system settings'
          : paused
            ? 'Resume 3D motion'
            : 'Pause 3D motion'
      );
      toggle.disabled = motion.matches;
    }
    if (noMotion()) {
      countFrames.forEach(cancelAnimationFrame);
      countFrames.clear();
      main.querySelectorAll('.counter').forEach((el) => {
        el.textContent = `${el.dataset.target || 0}${el.dataset.suffix || ''}`;
      });
    }
  };

  if (toggle) {
    listen(toggle, 'click', () => {
      paused = !paused;
      try { localStorage.setItem('portfolio-motion-paused', String(paused)); } catch {}
      applyMotion();
    });
  }
  listen(motion, 'change', applyMotion);
  applyMotion();

  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach(({ target: el, isIntersecting }) => {
        if (!isIntersecting) return;
        counterObserver.unobserve(el);
        const value = Number(el.dataset.target);
        const suffix = el.dataset.suffix || '';
        if (noMotion() || !Number.isFinite(value) || value < 0) return;
        el.setAttribute('aria-label', `${value}${suffix}`);
        const start = performance.now();
        let id;
        const tick = (now) => {
          countFrames.delete(id);
          if (noMotion()) {
            el.textContent = `${value}${suffix}`;
            return;
          }
          const t = Math.min(1, (now - start) / 650);
          el.textContent = `${Math.round(value * (1 - Math.pow(1 - t, 3)))}${suffix}`;
          if (t < 1) {
            id = requestAnimationFrame(tick);
            countFrames.add(id);
          }
        };
        id = requestAnimationFrame(tick);
        countFrames.add(id);
      });
    }, { threshold: 0.35 });
    main.querySelectorAll('.counter').forEach((el) => counterObserver.observe(el));
    observers.push(counterObserver);
  }

  // Tech stack category filters
  const skillGrid = main.querySelector('.tech-stack-grid');
  let skillControls;
  if (skillGrid) {
    const groups = [...skillGrid.querySelectorAll('.tech-group')];
    skillControls = document.createElement('div');
    skillControls.className = 'next-skill-filter';
    skillControls.setAttribute('role', 'group');
    skillControls.setAttribute('aria-label', 'Filter technologies');
    ['All', ...groups.map((g) => g.querySelector('h3')?.textContent.trim())].forEach((name, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'outline outline--pill outline--interactive outline--no-glow';
      button.textContent = name;
      button.setAttribute('aria-pressed', String(i === 0));
      skillControls.append(button);
      listen(button, 'click', () => {
        [...skillControls.children].forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        groups.forEach((g, j) => { g.hidden = i !== 0 && j !== i - 1; });
      });
    });
    skillGrid.before(skillControls);
  }

  // Interactive AI Receptionist Simulation
  const demo = main.querySelector('[data-receptionist-demo]');
  if (demo) {
    let industries = defaultIndustries;
    if (demo.dataset.industriesJson) {
      try {
        const parsed = JSON.parse(demo.dataset.industriesJson);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length) {
          industries = parsed;
        }
      } catch {}
    }
    const log = demo.querySelector('.next-chat');
    const choices = demo.querySelector('.next-choices');
    const status = demo.querySelector('[data-demo-state]');
    const tabs = [...demo.querySelectorAll('[data-industry]')];
    let industry = Object.keys(industries)[0] || 'healthcare';
    let service = '';
    let slot = '';

    let vizWrap = demo.querySelector('.next-receptionist-viz');
    if (!vizWrap) {
      vizWrap = document.createElement('div');
      vizWrap.className = 'next-receptionist-viz';
      vizWrap.innerHTML = '<canvas width="240" height="52" aria-hidden="true"></canvas><div class="next-viz-status"><label>VOICE CO-PILOT READY</label></div>';
      demo.querySelector('.next-console-head')?.after(vizWrap);
    }

    const vizCanvas = vizWrap.querySelector('canvas');
    const vCtx = vizCanvas?.getContext('2d');
    let speechEnergy = 0.4;
    let vizRaf = 0;
    let vizElapsed = 0;
    let vizLast = 0;

    const pulseSpeech = (boost = 1.0) => {
      speechEnergy = Math.min(2.2, speechEnergy + boost);
    };

    const drawViz = (now) => {
      vizRaf = 0;
      if (noMotion() || !vCtx || document.hidden) return;
      if (!vizLast) vizLast = now;
      const dt = Math.min(0.06, (now - vizLast) / 1000);
      vizLast = now;
      vizElapsed += dt;
      speechEnergy += (0.35 - speechEnergy) * 0.08;

      const w = vizCanvas.width;
      const h = vizCanvas.height;
      vCtx.clearRect(0, 0, w, h);

      vCtx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const amp = (4 + speechEnergy * 9) * Math.sin((x / w) * Math.PI);
        const y = h * 0.5 + Math.sin(x * 0.06 + vizElapsed * 5.2) * amp;
        if (x === 0) vCtx.moveTo(x, y);
        else vCtx.lineTo(x, y);
      }
      vCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      vCtx.lineWidth = 1.5;
      vCtx.stroke();

      vizRaf = requestAnimationFrame(drawViz);
    };

    if (!noMotion()) {
      vizRaf = requestAnimationFrame(drawViz);
      removers.push(() => { if (vizRaf) cancelAnimationFrame(vizRaf); });
    }

    const addMessage = (text, role = 'agent') => {
      const p = document.createElement('p');
      p.className = `next-msg next-msg-${role}`;
      p.textContent = text;
      log.append(p);
      log.scrollTop = log.scrollHeight;
      pulseSpeech(role === 'agent' ? 1.5 : 0.8);
    };

    const setStep = (n, text) => {
      status.textContent = text;
      main.querySelectorAll('[data-flow]').forEach((el) => {
        const i = Number(el.dataset.flow);
        el.classList.toggle('is-complete', i < n);
        el.classList.toggle('is-current', i === n);
      });
    };

    const options = (items) => {
      choices.replaceChildren();
      items.forEach(([label, action]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'outline outline--pill outline--interactive';
        b.textContent = label;
        b.addEventListener('click', () => {
          const focusWasHere = choices.contains(document.activeElement);
          pulseSpeech(1.1);
          action();
          if (focusWasHere) (choices.querySelector('button') || demo.querySelector('[data-demo-reset]'))?.focus({ preventScroll: true });
        });
        choices.append(b);
      });
    };

    const start = (key) => {
      industry = key;
      service = '';
      slot = '';
      log.replaceChildren();
      tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.industry === key)));
      pulseSpeech(1.6);
      addMessage(`Hello! Welcome to our demo ${industries[key].name}. How can I help you today?`);
      setStep(0, 'Step 1 of 4 · Choose a service');
      options(industries[key].services.map((name) => [name, () => selectService(name)]));
    };

    const selectService = (name) => {
      service = name;
      addMessage(`I’d like to request: ${name}.`, 'user');
      addMessage('Of course. Here are two example appointment times. Which works for you?');
      setStep(1, 'Step 2 of 4 · Select a sample time');
      options(['Tomorrow · 10:00 AM', 'Tomorrow · 2:30 PM'].map((time) => [time, () => selectSlot(time)]));
    };

    const selectSlot = (time) => {
      slot = time;
      addMessage(time, 'user');
      addMessage(`Great. Your sample request is ${service} at ${slot}. Shall I confirm this demonstration?`);
      setStep(2, 'Step 3 of 4 · Review');
      options([['Confirm demo', confirm], ['Choose another time', () => selectService(service)]]);
    };

    const confirm = () => {
      addMessage('Confirm demo', 'user');
      addMessage('Demo complete! In a deployed system, a calendar integration could check availability and create a real booking. No appointment has been made here.');
      setStep(4, 'Step 4 of 4 · Demo complete');
      pulseSpeech(2.0);
      options([['Try again', () => start(industry)]]);
    };

    tabs.forEach((b) => listen(b, 'click', () => start(b.dataset.industry)));
    listen(demo.querySelector('[data-demo-reset]'), 'click', () => start(industry));
    start(industry);
  }

  return () => {
    removers.forEach((fn) => fn());
    observers.forEach((o) => o.disconnect());
    countFrames.forEach(cancelAnimationFrame);
    countFrames.clear();
    main.querySelectorAll('.counter').forEach((el) => {
      el.textContent = `${el.dataset.target || 0}${el.dataset.suffix || ''}`;
    });
    skillControls?.remove();
    main.querySelectorAll('.tech-group[hidden]').forEach((el) => { el.hidden = false; });
    document.body.classList.remove('modern-motion-off');
  };
}
