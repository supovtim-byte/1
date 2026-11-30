// Native Kinescope background settings supply the muted animated poster.
// Destroy offscreen players so they stop streaming and release their resources.
const calmKinescopeButtons = [...document.querySelectorAll('[data-kinescope]')];
const calmKinescopeDialog = document.querySelector('#video-review-dialog');
const calmKinescopeVisible = new Set();
const calmKinescopeMotion = matchMedia('(prefers-reduced-motion: reduce)');
let calmKinescopeOpener;
let calmKinescopeFull;
function calmKinescopeFrame(button, preview) {
  const frame = document.createElement('iframe');
  frame.src = 'https://kinescope.io/embed/' + encodeURIComponent(button.dataset.kinescope) + (preview ? '?autoplay=1&muted=1' : '?autoplay=1&muted=0&controls=1');
  frame.title = button.dataset.videoTitle;
  frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
  frame.allowFullscreen = !preview;
  if (preview) { frame.tabIndex = -1; frame.setAttribute('aria-hidden', 'true'); }
  return frame;
}
function calmKinescopeUpdate(button) {
  const circle = button.closest('.calm-video-circle');
  const existing = circle.querySelector('iframe');
  const active = calmKinescopeVisible.has(button) && !document.hidden && !calmKinescopeDialog.open && !calmKinescopeMotion.matches && !navigator.connection?.saveData;
  if (!active) {
    existing?.remove();
    circle.classList.remove('has-preview');
  } else if (!existing) {
    const frame = calmKinescopeFrame(button, true);
    frame.addEventListener('load', () => { if (frame.isConnected) circle.classList.add('has-preview'); });
    circle.prepend(frame);
  }
}
function calmKinescopeUpdateAll() { calmKinescopeButtons.forEach(calmKinescopeUpdate); }
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= .5) calmKinescopeVisible.add(entry.target);
      else calmKinescopeVisible.delete(entry.target);
      calmKinescopeUpdate(entry.target);
    }
  }, { threshold: [0, .5] });
  calmKinescopeButtons.forEach(button => observer.observe(button));
}
document.addEventListener('visibilitychange', calmKinescopeUpdateAll);
calmKinescopeMotion.addEventListener('change', calmKinescopeUpdateAll);
for (const button of calmKinescopeButtons) {
  button.addEventListener('click', () => {
    calmKinescopeOpener = button;
    calmKinescopeDialog.querySelector('h2').textContent = button.dataset.videoTitle;
    calmKinescopeDialog.querySelector('video').hidden = true;
    calmKinescopeDialog.querySelector('.video-review-unavailable').hidden = true;
    calmKinescopeFull = calmKinescopeFrame(button, false);
    calmKinescopeFull.className = 'calm-kinescope-full';
    calmKinescopeDialog.querySelector('.dialog-copy').append(calmKinescopeFull);
    calmKinescopeDialog.showModal();
    calmKinescopeUpdateAll();
  });
}
calmKinescopeDialog.addEventListener('close', () => {
  calmKinescopeFull?.remove();
  calmKinescopeFull = null;
  calmKinescopeOpener?.focus({ preventScroll: true });
  calmKinescopeUpdateAll();
});
