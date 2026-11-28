import { buildRecipeSearchUrl } from 'lib/recipe-query.mjs';
import PostsGrid from './posts-grid';
import RecipeSearchForm from './recipe-search-form';
import Link from 'next/link';
import RecipePagination from './recipe-pagination';

const AllPosts = ({ query, results }) => {
  return (
    <section
      aria-labelledby="archive-heading"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-12"
    >
      <header className="mb-8 flex flex-col gap-6 border-b border-oat pb-8 md:mb-10 md:flex-row md:items-end md:justify-between md:pb-10">
        <div className="max-w-2xl">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
            The recipe collection
          </p>
          <h1
            id="archive-heading"
            className="font-editorial text-4xl leading-tight text-brand md:text-6xl"
          >
            All Posts
          </h1>
          <p className="mt-4 max-w-prose text-base leading-relaxed text-ink">
            Every recipe from Maya's kitchen, all in one place. Find a new
            weeknight favourite or return to a dish you love.
          </p>
        </div>
      </header>
      <RecipeSearchForm key={buildRecipeSearchUrl(query)} query={query} />
      <section aria-labelledby="recipe-results-heading">
        <h2 id="recipe-results-heading" className="sr-only">
          Recipe results
        </h2>
        <p role="status" className="mb-4 text-sm font-medium text-brand">
          {results.totalResults
            ? `Showing ${results.start}-${results.end} of ${results.totalResults} recipes`
            : '0 recipes found'}
        </p>
        {results.items.length ? (
          <PostsGrid posts={results.items} eagerImages={3} />
        ) : (
          <div className="rounded-xl border border-oat bg-canvas p-8 text-center">
            <h3 className="font-editorial text-2xl text-brand">
              No recipes found
            </h3>
            <p className="my-3 text-ink">
              Try another search term or fewer filters.
            </p>
            <Link href={'/posts'} className="text-brand underline">
              Browse all recipes
            </Link>
          </div>
        )}
      </section>
      <RecipePagination
        query={query}
        page={results.page}
        totalPages={results.totalPages}
      />
    </section>
  );
};
export default AllPosts;
