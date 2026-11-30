// Portfolio V7.0 — Film Story Cinematic Extras
// 1. Vintage 35mm Rolling Countdown Leader Loader
// 2. Play / View Ring Custom Cursor (Desktop Only)
// 3. 3D Card Hover Perspective Tilt
// Strictly respects prefers-reduced-motion and touch device battery/performance.

export function initFilmStoryExtras() {
  if (typeof window === 'undefined') return () => {};

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const isFinePointer = window.matchMedia('(pointer: fine)').matches;

  // ==========================================
  // 1. VINTAGE 35MM ROLLING COUNTDOWN LOADER
  // ==========================================
  let loaderEl = document.getElementById('film-loader');
  let countdownTimer = null;

  if (!loaderEl && !motion.matches && !sessionStorage.getItem('film-loader-seen')) {
    loaderEl = document.createElement('div');
    loaderEl.id = 'film-loader';
    loaderEl.className = 'film-loader';
    loaderEl.setAttribute('aria-hidden', 'true');
    loaderEl.innerHTML = `
      <div class="film-loader-backdrop"></div>
      <div class="film-loader-frame">
        <div class="film-loader-circle">
          <div class="film-loader-sweep"></div>
          <div class="film-loader-crosshair-h"></div>
          <div class="film-loader-crosshair-v"></div>
          <div class="film-loader-num" data-film-count>3</div>
        </div>
        <div class="film-loader-sub">ROLLING SCENE // 35MM · 24FPS</div>
      </div>
    `;
    document.body.appendChild(loaderEl);

    const countEl = loaderEl.querySelector('[data-film-count]');
    let count = 3;

    countdownTimer = setInterval(() => {
      count -= 1;
      if (count > 0) {
        if (countEl) countEl.textContent = String(count);
      } else {
        clearInterval(countdownTimer);
        countdownTimer = null;
        if (countEl) countEl.textContent = '●';
        dismissLoader();
      }
    }, 400);

    // Safety fallback: dismiss after 1.4s max
    setTimeout(() => {
      dismissLoader();
    }, 1400);
  }

  function dismissLoader() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    if (loaderEl && !loaderEl.classList.contains('dismissed')) {
      loaderEl.classList.add('dismissed');
      sessionStorage.setItem('film-loader-seen', 'true');
      setTimeout(() => {
        loaderEl?.remove();
      }, 500);
    }
  }

  // ==========================================
  // 2. PLAY / VIEW RING CUSTOM CURSOR
  // ==========================================
  let cursorFollower = null;
  let cursorDot = null;
  let cursorRaf = 0;
  let mouseX = -100;
  let mouseY = -100;
  let ringX = -100;
  let ringY = -100;

  if (isFinePointer && !motion.matches) {
    document.body.classList.add('cinematic-cursor');
    cursorFollower = document.createElement('div');
    cursorFollower.className = 'film-cursor-follower';
    cursorFollower.setAttribute('aria-hidden', 'true');
    cursorFollower.innerHTML = '<span class="film-cursor-label">VIEW ↗</span>';

    cursorDot = document.createElement('div');
    cursorDot.className = 'film-cursor-dot';
    cursorDot.setAttribute('aria-hidden', 'true');

    document.body.appendChild(cursorFollower);
    document.body.appendChild(cursorDot);

    const onPointerMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (cursorDot) {
        cursorDot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
    };

    const updateCursor = () => {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      if (cursorFollower) {
        cursorFollower.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      cursorRaf = requestAnimationFrame(updateCursor);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    cursorRaf = requestAnimationFrame(updateCursor);

    // Interactive element hover listeners
    const handleMouseOver = (e) => {
      const target = e.target.closest(
        '.project-card, .home-featured-card, .home-project-link, .scope-card, button, .button, a'
      );
      if (!cursorFollower) return;

      if (target?.closest('.project-card, .home-featured-card, .home-project-link')) {
        cursorFollower.classList.add('is-project-hover');
        cursorFollower.classList.remove('is-clickable-hover');
      } else if (target) {
        cursorFollower.classList.add('is-clickable-hover');
        cursorFollower.classList.remove('is-project-hover');
      } else {
        cursorFollower.classList.remove('is-project-hover', 'is-clickable-hover');
      }
    };

    document.addEventListener('mouseover', handleMouseOver, { passive: true });
  }

  // ==========================================
  // 3. 3D CARD HOVER PERSPECTIVE TILT
  // ==========================================
  const cards = document.querySelectorAll(
    '.project-card, .home-featured-card, .scope-card, .credential-card'
  );
  const cardCleanups = [];

  if (!motion.matches && !isTouch) {
    cards.forEach((card) => {
      const handleTilt = (e) => {
        const rect = card.getBoundingClientRect();
        const normX = (e.clientX - rect.left) / rect.width - 0.5;
        const normY = (e.clientY - rect.top) / rect.height - 0.5;
        const tiltX = -normY * 8; // degrees
        const tiltY = normX * 8;

        card.style.transform = `perspective(1000px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`;
      };

      const handleReset = () => {
        card.style.transform = '';
      };

      card.addEventListener('pointermove', handleTilt, { passive: true });
      card.addEventListener('pointerleave', handleReset, { passive: true });

      cardCleanups.push(() => {
        card.removeEventListener('pointermove', handleTilt);
        card.removeEventListener('pointerleave', handleReset);
        card.style.transform = '';
      });
    });
  }

  // Cleanup on route change or teardown
  return () => {
    dismissLoader();
    if (cursorRaf) cancelAnimationFrame(cursorRaf);
    cursorFollower?.remove();
    cursorDot?.remove();
    cardCleanups.forEach((fn) => fn());
    document.body.classList.remove('cinematic-cursor');
  };
}
