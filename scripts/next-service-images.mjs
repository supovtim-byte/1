import fs from 'node:fs';

const home = JSON.parse(fs.readFileSync(new URL('../data/metelitsa-2-home.json', import.meta.url), 'utf8'));
const images = new Map(home.services.map(({href, image}) => [href, image]));

// The homepage is the source of truth for featured service photos in Metelitsa 2.
export function homeServiceImage(href) {
  return images.get(href);
}
