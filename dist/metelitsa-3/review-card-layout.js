// Fit complete review text into the available card space, keeping whole lines.
// The shared review dialog continues to show the entire review on click.
const reviewParagraphs = document.querySelectorAll('.home-new-page .review-card > p, .service-home-deck .review-card > p');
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

