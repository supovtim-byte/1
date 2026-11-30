// Fit complete review text into the available card space, keeping whole lines.
// The shared review dialog continues to show the entire review on click.
const reviewParagraphs = document.querySelectorAll('.home-new-page .review-card > p');
const fitReviewText = paragraph => {
  const lineHeight = Number.parseFloat(getComputedStyle(paragraph).lineHeight);
  const text = paragraph.querySelector('.home-review-text');
  if (text && lineHeight > 0) {
    text.style.webkitLineClamp = String(Math.max(1, Math.floor((paragraph.clientHeight + 1) / lineHeight)));
  }
};
const reviewTextObserver = new ResizeObserver(entries => {
  for (const { target } of entries) fitReviewText(target);
});
for (const paragraph of reviewParagraphs) reviewTextObserver.observe(paragraph);
document.fonts.ready.then(() => reviewParagraphs.forEach(fitReviewText));

// The photographic strip drifts backward first, then forward, without a jump.
const careWindow = document.querySelector('.home-care-window');
if (careWindow) {
  const careStrip = careWindow.querySelector('.home-care-strip');
  const updateCareTravel = () => {
    if (!careWindow.clientWidth) return;
    // Cover the complete row on every screen, including the leading photos.
    const end = Math.max(0, careStrip.scrollWidth - careWindow.clientWidth);
    careStrip.style.setProperty('--care-start', '0px');
    careStrip.style.setProperty('--care-end', `${-end}px`);
    careStrip.style.setProperty('--care-duration', `${Math.max(12, end / 30)}s`);
  };
  const careResizeObserver = new ResizeObserver(updateCareTravel);
  careResizeObserver.observe(careWindow);
  careResizeObserver.observe(careStrip);
  updateCareTravel();
  new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('is-visible', entry.isIntersecting);
  }, { threshold: .1 }).observe(careWindow);
  const syncCareMotion = () => careWindow.classList.toggle('is-document-hidden', document.hidden);
  document.addEventListener('visibilitychange', syncCareMotion);
  syncCareMotion();
}
