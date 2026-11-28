import { buildRecipeSearchUrl } from 'lib/recipe-query.mjs';
import Link from 'next/link';

export default function RecipePagination({ query, page, totalPages }) {
  if (totalPages < 2) return null;
  const href = (target) => buildRecipeSearchUrl({ ...query, page: target });
  const style =
    'rounded-lg border border-oat px-3 py-2 text-brand hover:bg-lavender focus-visible:outline-2 focus-visible:outline-brand';
  return (
    <nav
      aria-label="Recipe pagination"
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
    >
      {page > 1 && (
        <Link className={style} href={href(page - 1)}>
          Previous
        </Link>
      )}
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) =>
        number === page ? (
          <span
            key={number}
            aria-current="page"
            aria-label={`Page ${number}`}
            className="rounded-lg bg-brand px-3 py-2 text-white"
          >
            {number}
          </span>
        ) : (
          <Link
            key={number}
            aria-label={`Page ${number}`}
            className={style}
            href={href(number)}
          >
            {number}
          </Link>
        ),
      )}
      {page < totalPages && (
        <Link className={style} href={href(page + 1)}>
          Next
        </Link>
      )}
    </nav>
  );
}
