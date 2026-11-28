import {
  CATEGORY_LABELS,
  compareByDate,
  toRecipeSummary,
} from './recipe-summary.mjs';

export const PAGE_SIZE = 9;

export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function toSearchableRecipe(post) {
  const summary = toRecipeSummary(post);
  const searchText = normalizeSearchText(
    [
      summary.title,
      summary.excerpt,
      ...summary.categories.map((id) => CATEGORY_LABELS[id]),
      post.content,
    ]
      .filter(Boolean)
      .join(' '),
  );

  return { summary, searchText };
}

function compare(a, b, sort) {
  if (sort === 'title')
    return (
      a.title.localeCompare(b.title, 'en') || a.slug.localeCompare(b.slug, 'en')
    );
  if (sort === 'quickest') {
    const aTime = a.totalMinutes ?? Infinity;
    const bTime = b.totalMinutes ?? Infinity;
    if (aTime !== bTime) return aTime < bTime ? -1 : 1;
  }

  return compareByDate(a, b);
}

export function searchRecipes(posts, query, pageSize = PAGE_SIZE) {
  if (!Number.isSafeInteger(pageSize) || pageSize < 1)
    throw new RangeError('Invalid page size');
  const terms = normalizeSearchText(query.q).split(/\s+/u).filter(Boolean);
  const matches = posts
    .map(toSearchableRecipe)
    .filter(
      ({ summary, searchText }) =>
        terms.every((term) => searchText.includes(term)) &&
        (query.category === 'all' ||
          summary.categories.includes(query.category)) &&
        (query.maxMinutes === null ||
          (summary.totalMinutes !== null &&
            summary.totalMinutes <= query.maxMinutes)),
    )
    .map((record) => record.summary)
    .sort((a, b) => compare(a, b, query.sort));
  const totalResults = matches.length;
  const totalPages = Math.ceil(totalResults / pageSize);
  const page = Math.min(query.page, Math.max(1, totalPages));
  const offset = (page - 1) * pageSize;
  const items = matches.slice(offset, offset + pageSize);

  return {
    items,
    totalResults,
    totalPages,
    page,
    pageSize,
    start: totalResults ? offset + 1 : 0,
    end: offset + items.length,
  };
}
