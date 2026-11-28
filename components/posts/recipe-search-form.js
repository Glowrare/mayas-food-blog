import Link from 'next/link';
import Form from 'next/form';
import { CATEGORY_LABELS } from 'lib/recipe-summary.mjs';
import { DURATION_OPTIONS, QUERY_LIMIT } from 'lib/recipe-query.mjs';

const field =
  'w-full rounded-lg border border-oat bg-canvas px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-brand';
const label = 'block text-sm font-medium text-brand';

export default function RecipeSearchForm({ query }) {
  return (
    <Form
      action="/posts"
      role="search"
      aria-label="Recipe search"
      className="mb-8 space-y-4 rounded-xl border border-oat bg-canvas p-4 sm:p-6"
    >
      <div>
        <label htmlFor="recipe-q" className={label}>
          Search recipes
        </label>
        <input
          id="recipe-q"
          name="q"
          type="search"
          maxLength={QUERY_LIMIT}
          defaultValue={query.q}
          placeholder="Search recipes or ingredients"
          className={field}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="recipe-category" className={label}>
            Category
          </label>
          <select
            id="recipe-category"
            name="category"
            defaultValue={query.category}
            className={field}
          >
            <option value="all">All categories</option>
            {Object.entries(CATEGORY_LABELS).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="recipe-time" className={label}>
            Cooking time
          </label>
          <select
            id="recipe-time"
            name="maxMinutes"
            defaultValue={query.maxMinutes ?? ''}
            className={field}
          >
            <option value="">Any duration</option>
            {DURATION_OPTIONS.map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes} minutes or less
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="recipe-sort" className={label}>
            Sort by
          </label>
          <select
            id="recipe-sort"
            name="sort"
            defaultValue={query.sort}
            className={field}
          >
            <option value="newest">Newest first</option>
            <option value="title">Title A–Z</option>
            <option value="quickest">Quickest first</option>
          </select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          className="rounded-lg bg-brand px-5 py-3 font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Find recipes
        </button>
        <Link href="/posts" className="text-brand underline">
          Clear filters
        </Link>
      </div>
    </Form>
  );
}
