// Preload near the viewport, retain the poster until Kinescope reports Playing,
// and release players once their circles are well outside the viewport.
const calmButtons = [...document.querySelectorAll('[data-kinescope]')];
const calmDialog = document.querySelector('#video-review-dialog');
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
const calmStates = new Map(calmButtons.map(button => [button, { near: false, visible: false }]));
let calmSdk;
let calmOpener;
let calmFull;
let calmPlayerId = 0;
function calmLoadSdk() {
  if (window.Kinescope?.IframePlayer) return Promise.resolve(window.Kinescope.IframePlayer);
  if (!calmSdk) calmSdk = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://player.kinescope.io/v2.202.2/iframe.player.js';
    script.onload = () => window.Kinescope?.IframePlayer ? resolve(window.Kinescope.IframePlayer) : reject(new Error('Player unavailable'));
    script.onerror = () => reject(new Error('Player unavailable'));
    document.head.append(script);
  });
  return calmSdk;
}
function calmFrame(button, preview) {
  const frame = document.createElement('iframe');
  frame.id = 'calm-kinescope-' + (++calmPlayerId);
  frame.title = button.dataset.videoTitle;
  frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
  frame.allowFullscreen = !preview;
  if (preview) { frame.tabIndex = -1; frame.setAttribute('aria-hidden', 'true'); }
  return frame;
}
function calmDestroy(holder) {
  if (!holder) return;
  holder.disposed = true;
  holder.player?.destroy().catch(() => {});
  holder.frame.remove();
}
function calmUpdate(button) {
  const state = calmStates.get(button);
  const circle = button.closest('.calm-video-circle');
  const allowed = state.near && !document.hidden && !calmDialog.open && !calmMotion.matches && !navigator.connection?.saveData;
  if (!allowed) {
    calmDestroy(state.holder);
    state.holder = null;
    circle.classList.remove('has-preview');
    return;
  }
  if (!state.holder) {
    const holder = { frame: calmFrame(button, true), disposed: false, playRequested: false };
    state.holder = holder;
    circle.prepend(holder.frame);
    calmLoadSdk().then(api => {
      if (holder.disposed) return null;
      return api.create(holder.frame.id, {
        url: 'https://kinescope.io/embed/' + encodeURIComponent(button.dataset.kinescope),
        behaviour: { autoPlay: false, background: true, volume: 0, loop: true },
        ui: { title: false, progressBar: false, buttonsBar: false },
        errorScreen: false,
      });
    }).then(player => {
      if (!player) return;
      if (holder.disposed) { player.destroy().catch(() => {}); return; }
      holder.player = player;
      player.on('playing', () => {
        if (!holder.disposed && state.visible && !document.hidden && !calmDialog.open) circle.classList.add('has-preview');
      });
      player.on('error', () => circle.classList.remove('has-preview'));
      calmUpdate(button);
    }).catch(() => {
      if (!holder.disposed) { calmDestroy(holder); circle.classList.remove('has-preview'); }
    });
  }
  const holder = state.holder;
  if (!holder.player || holder.disposed) return;
  if (state.visible && !holder.playRequested) {
    holder.playRequested = true;
    holder.player.play().catch(() => {
      holder.playRequested = false;
      circle.classList.remove('has-preview');
    });
  } else if (!state.visible && holder.playRequested) {
    holder.playRequested = false;
    holder.player.pause().catch(() => {});
  }
}
function calmUpdateAll() { calmButtons.forEach(calmUpdate); }
if ('IntersectionObserver' in window) {
  const nearby = new IntersectionObserver(entries => {
    entries.forEach(entry => { calmStates.get(entry.target).near = entry.isIntersecting; calmUpdate(entry.target); });
  }, { rootMargin: '400px 0px', threshold: 0 });
  const visible = new IntersectionObserver(entries => {
    entries.forEach(entry => { calmStates.get(entry.target).visible = entry.isIntersecting && entry.intersectionRatio >= .5; calmUpdate(entry.target); });
  }, { threshold: [0, .5] });
  calmButtons.forEach(button => { nearby.observe(button); visible.observe(button); });
}
document.addEventListener('visibilitychange', calmUpdateAll);
calmMotion.addEventListener('change', calmUpdateAll);
for (const button of calmButtons) button.addEventListener('click', () => {
  calmOpener = button;
  calmDialog.querySelector('h2').textContent = button.dataset.videoTitle;
  calmDialog.querySelector('video').hidden = true;
  const unavailable = calmDialog.querySelector('.video-review-unavailable');
  unavailable.hidden = true;
  const holder = { frame: calmFrame(button, false), disposed: false };
  calmFull = holder;
  holder.frame.className = 'calm-kinescope-full';
  calmDialog.querySelector('.dialog-copy').append(holder.frame);
  calmDialog.showModal();
  calmUpdateAll();
  calmLoadSdk().then(api => holder.disposed ? null : api.create(holder.frame.id, {
    url: 'https://kinescope.io/embed/' + encodeURIComponent(button.dataset.kinescope),
    behaviour: { autoPlay: true, background: false, volume: 1 },
    ui: { title: false, progressBar: true, buttonsBar: true },
    errorScreen: false,
  })).then(player => {
    if (!player) return;
    if (holder.disposed) player.destroy().catch(() => {});
    else holder.player = player;
  }).catch(() => { if (!holder.disposed) { holder.frame.remove(); unavailable.hidden = false; } });
});
calmDialog.addEventListener('close', () => {
  calmDestroy(calmFull);
  calmFull = null;
  calmOpener?.focus({ preventScroll: true });
  calmUpdateAll();
});
