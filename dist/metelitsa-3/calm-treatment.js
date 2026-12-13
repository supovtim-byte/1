// Native range controls support pointer, touch and keyboard comparison.
for (const range of document.querySelectorAll('[data-calm-compare]')) {
  const comparison = range.closest('.calm-comparison');
  const update = () => {
    const before = Math.max(0, Math.min(100, Number(range.value)));
    comparison.style.setProperty('--compare-position', before + '%');
    range.setAttribute('aria-valuetext', `До лечения — ${before}%, после лечения — ${100 - before}%`);
  };
  range.addEventListener('input', update);
  update();
}

const imageDialog = document.querySelector('#calm-image-dialog');
const imageTitle = imageDialog.querySelector('h2');
const reviewImage = imageDialog.querySelector('[data-calm-review-image]');
let imageOpener;
for (const link of document.querySelectorAll('[data-calm-review]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    imageOpener = link;
    imageTitle.textContent = link.dataset.reviewTitle;
    reviewImage.src = link.href;
    reviewImage.alt = link.querySelector('img').alt;
    reviewImage.hidden = false;
    imageDialog.showModal();
    imageDialog.scrollTop = 0;
    imageTitle.focus({ preventScroll: true });
  });
}
imageDialog.addEventListener('close', () => imageOpener?.focus({ preventScroll: true }));
