{
// Autoplay and dragging share one bounded scroll position on every device.
const careWindow = document.querySelector('.home-care-window');
if (careWindow) {
  const careStrip = careWindow.querySelector('.home-care-strip');
  const careReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const careSpeed = 40; // Pixels per second, with no acceleration or easing.
  let careLimit = 0;
  let carePosition = careWindow.scrollLeft || (window.innerWidth > 600 ? 655 * careStrip.firstElementChild.getBoundingClientRect().width / 402 : 0);
  let careRenderedPosition = carePosition;
  let careDirection = 1;
  let careVisible = false;
  let careFrame = 0;
  let careLastTime = null;
  let careGesture = null;

  const syncNativeCareScroll = () => {
    const actual = Math.max(0, Math.min(careLimit, careWindow.scrollLeft));
    if (Math.abs(actual - careRenderedPosition) > .5) carePosition = actual;
    careRenderedPosition = actual;
  };
  const moveCareTo = position => {
    carePosition = Math.max(0, Math.min(careLimit, position));
    careWindow.scrollLeft = carePosition;
    // Preserve fractional autoplay progress even if the browser rounds scrollLeft.
    careRenderedPosition = careWindow.scrollLeft;
    if (carePosition >= careLimit) careDirection = -1;
    if (carePosition <= 0) careDirection = 1;
  };
  const careCanPlay = () => careVisible && !document.hidden && !careReducedMotion.matches && careLimit > 0;
  const stepCare = time => {
    careFrame = 0;
    if (!careCanPlay()) return;
    syncNativeCareScroll();
    const elapsed = careLastTime === null ? 0 : Math.min((time - careLastTime) / 1000, .05);
    careLastTime = time;
    moveCareTo(carePosition + careDirection * careSpeed * elapsed);
    careFrame = requestAnimationFrame(stepCare);
  };
  const syncCarePlayback = () => {
    if (!careCanPlay()) {
      cancelAnimationFrame(careFrame);
      careFrame = 0;
      careLastTime = null;
    } else if (!careFrame) {
      careLastTime = null;
      careFrame = requestAnimationFrame(stepCare);
    }
  };
  const updateCareTravel = () => {
    if (!careWindow.clientWidth) return;
    careLimit = Math.max(0, careWindow.scrollWidth - careWindow.clientWidth);
    moveCareTo(carePosition);
    syncCarePlayback();
  };
  const careResizeObserver = new ResizeObserver(updateCareTravel);
  careResizeObserver.observe(careWindow);
  careResizeObserver.observe(careStrip);
  updateCareTravel();
  new IntersectionObserver(entries => {
    careVisible = entries[0].isIntersecting;
    syncCarePlayback();
  }, { threshold: .1 }).observe(careWindow);
  document.addEventListener('visibilitychange', syncCarePlayback);
  careReducedMotion.addEventListener('change', syncCarePlayback);
  careWindow.addEventListener('scroll', syncNativeCareScroll, { passive: true });
  careWindow.addEventListener('dragstart', event => event.preventDefault());

  careWindow.addEventListener('pointerdown', event => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    syncNativeCareScroll();
    careGesture = { id: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, dragging: false };
    careWindow.setPointerCapture(event.pointerId);
  });
  careWindow.addEventListener('pointermove', event => {
    if (!careGesture || event.pointerId !== careGesture.id) return;
    if (!careGesture.dragging) {
      const dx = Math.abs(event.clientX - careGesture.startX);
      const dy = Math.abs(event.clientY - careGesture.startY);
      if (dx < 5 || dx <= dy) return;
      careGesture.dragging = true;
      careWindow.classList.add('is-dragging');
    }
    if (event.cancelable) event.preventDefault();
    syncNativeCareScroll();
    moveCareTo(carePosition + careGesture.lastX - event.clientX);
    careGesture.lastX = event.clientX;
  }, { passive: false });
  const finishCareDrag = event => {
    if (!careGesture || event.pointerId !== careGesture.id) return;
    const id = careGesture.id;
    careGesture = null;
    careWindow.classList.remove('is-dragging');
    if (careWindow.hasPointerCapture(id)) careWindow.releasePointerCapture(id);
  };
  careWindow.addEventListener('pointerup', finishCareDrag);
  careWindow.addEventListener('pointercancel', finishCareDrag);
  careWindow.addEventListener('lostpointercapture', finishCareDrag);
  careWindow.addEventListener('keydown', event => {
    syncNativeCareScroll();
    const destinations = { ArrowLeft: carePosition - 80, ArrowRight: carePosition + 80, Home: 0, End: careLimit };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    moveCareTo(destinations[event.key]);
  });
}

// Fit complete review text into the available card space, keeping whole lines.
// The shared review dialog continues to show the entire review on click.
const reviewParagraphs = document.querySelectorAll('.home-figma-page .review-card > p, .service-home-deck .review-card > p');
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


}
