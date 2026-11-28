import { CATEGORY_LABELS } from './recipe-summary.mjs';

export const SORT_OPTIONS = ['newest', 'title', 'quickest'];
export const DURATION_OPTIONS = [15, 30, 45, 60];
export const QUERY_LIMIT = 120;
export const DEFAULT_QUERY = Object.freeze({
  q: '',
  category: 'all',
  maxMinutes: null,
  sort: 'newest',
  page: 1,
});

function read(params, key) {
  const value =
    params instanceof URLSearchParams ? params.get(key) : params?.[key];
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === 'string' ? first.trim() : '';
}

export function parseRecipeQuery(params = {}) {
  const q = Array.from(read(params, 'q').replace(/\s+/gu, ' '))
    .slice(0, QUERY_LIMIT)
    .join('')
    .trim();
  const category = read(params, 'category').toLowerCase();
  const duration = read(params, 'maxMinutes');
  const sort = read(params, 'sort').toLowerCase();
  const rawPage = read(params, 'page');
  const page = Number(rawPage);

  return {
    q,
    category: Object.hasOwn(CATEGORY_LABELS, category) ? category : 'all',
    maxMinutes: DURATION_OPTIONS.map(String).includes(duration)
      ? Number(duration)
      : null,
    sort: SORT_OPTIONS.includes(sort) ? sort : 'newest',
    page: /^[1-9]\d*$/.test(rawPage) && Number.isSafeInteger(page) ? page : 1,
  };
}

// Accept normalized query state only; destination is always internal
export function buildRecipeSearchUrl(query) {
  const params = new URLSearchParams();

  if (query.q) params.set('q', query.q);
  if (query.category !== 'all') params.set('category', query.category);
  if (query.maxMinutes !== null)
    params.set('maxMinutes', String(query.maxMinutes));
  if (query.sort !== 'newest') params.set('sort', query.sort);
  if (query.page > 1) params.set('page', String(query.page));

  const search = params.toString();
  return search ? `/posts?${search}` : '/posts';
}
