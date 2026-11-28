import AllPosts from 'components/posts/all-posts';
import { getAllPosts } from 'lib/posts-util';
import { parseRecipeQuery } from 'lib/recipe-query.mjs';
import { searchRecipes } from 'lib/recipe-search.mjs';

export const metadata = {
  title: "All Recipes | Maya's Kitchen Notes",
  description:
    'A list of weeknight recipes and simple nutrition notes from Maya Reyes.',
};

const AllPostsPage = async ({ searchParams }) => {
  const query = parseRecipeQuery(await searchParams);
  const results = searchRecipes(getAllPosts(), query);

  return <AllPosts query={query} results={results} />;
};

export default AllPostsPage;
