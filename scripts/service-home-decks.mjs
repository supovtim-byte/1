import fs from 'node:fs';
import { renderHomeNew } from './generate-home-new.mjs';
import { loadDoctors, updateRelatedCards } from './generate-doctors.mjs';

export function serviceHomeDecks() {
  const home = renderHomeNew();
  const section = id => home.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/section>`))[0];
  return {
    doctors: updateRelatedCards(section('doctors'), loadDoctors()).replace('class="section deck section-shell"', 'class="section deck section-shell service-home-deck"'),
    reviews: section('reviews').replace(/<ul class="clinic-ratings-grid home-review-ratings"[\s\S]*?<\/ul>/, '').replace('class="section deck section-shell"', 'class="section deck section-shell service-home-deck"'),
  };
}
export function applyServiceHomeDecks(html, { preserveStories = false } = {}) {
  const decks = serviceHomeDecks();
  if (preserveStories) {
    html = html.replace(/<section\b[^>]*\bid="reviews"[^>]*>[\s\S]*?<\/section>/, stories => decks.doctors + '\n' + decks.reviews + '\n' + stories.replaceAll('reviews-title', 'service-stories-title').replace('id="reviews"', 'id="service-stories"'));
  } else {
    for (const id of ['doctors', 'reviews']) html = html.replace(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/section>`), () => decks[id]);
  }
  return html.replace(/<body class="([^"]+)"/, '<body class="$1 service-home-decks"').replace('</head>', '<link rel="stylesheet" href="service-decks.css?v=20261201">\n<script src="review-card-layout.js?v=20261201" defer></script>\n</head>');
}
if (process.argv.includes('--apply')) process.stdout.write(applyServiceHomeDecks(fs.readFileSync(0, 'utf8')));
