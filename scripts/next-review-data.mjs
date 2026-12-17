import { deduplicateReviews } from './review-dedup.mjs';

export function allReviews(imported) {
  return deduplicateReviews([...imported.values()].flat());
}
