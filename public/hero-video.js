// Original local video. No third-party embeds, requests, or tracking.
export function initHeroVideo(main) {
  const video = main?.querySelector('[data-hero-video]');
  if (!video) return () => {};
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 600px)');
  const connection = navigator.connection;
  const removers = [];
  let visible = !('IntersectionObserver' in window), destroyed = false, failed = false, pending = false;
  let selected = '';
  const listen = (target, event, fn) => { target?.addEventListener?.(event, fn); removers.push(() => target?.removeEventListener?.(event, fn)); };
  const allowed = () => !destroyed && !failed && visible && !document.hidden && !motion.matches && !compact.matches && !connection?.saveData && !video.closest('.hero')?.classList.contains('v6-live') && !document.body.classList.contains('modern-motion-off');
  const hide = () => video.classList.remove('v5-video-playing');
  const sync = () => {
    if (!allowed()) { video.pause(); hide(); return; }
    if (!selected) {
      selected = video.canPlayType('video/webm; codecs="vp9"') ? video.dataset.webm : video.dataset.mp4;
      video.src = selected;
      video.muted = true;
    }
    if (pending || !video.paused) return;
    pending = true;
    // Rejections are normal when autoplay is denied or the tab loses visibility.
    Promise.resolve(video.play()).then(() => {
      if (!allowed()) { video.pause(); hide(); }
      else video.classList.add('v5-video-playing');
    }).catch(hide).finally(() => { pending = false; });
  };
  listen(video, 'playing', () => { if (allowed()) video.classList.add('v5-video-playing'); else video.pause(); });
  listen(video, 'pause', hide);
  listen(video, 'error', () => {
    hide();
    if (destroyed) return;
    if (selected === video.dataset.webm) { selected = video.dataset.mp4; video.src = selected; pending = false; sync(); }
    else { failed = true; video.pause(); }
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); sync(); }, {threshold: .05});
    io.observe(video.parentElement); removers.push(() => io.disconnect());
  }
  const observer = new MutationObserver(sync);
  observer.observe(document.body, {attributes: true, attributeFilter: ['class']});
  if (video.closest('.hero')) observer.observe(video.closest('.hero'), {attributes:true, attributeFilter:['class']});
  removers.push(() => observer.disconnect());
  listen(motion, 'change', sync); listen(compact, 'change', sync); listen(connection, 'change', sync); listen(document, 'visibilitychange', sync);
  sync();
  return () => { destroyed = true; removers.forEach(fn => fn()); video.pause(); hide(); video.removeAttribute('src'); video.load(); };
}
