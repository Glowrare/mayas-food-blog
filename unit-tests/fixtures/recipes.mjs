export function makeRecipe(overrides = {}) {
  return {
    slug: 'sample-recipe',
    title: 'Sample Recipe',
    excerpt: 'A delicious homemade recipe.',
    date: '2026-05-01',
    image: 'sample.jpg',
    isFeatured: false,
    categories: ['meatless'],
    totalMinutes: 30,
    content: '',
    ...overrides,
  };
}

export const recipes = [
  makeRecipe({
    slug: 'lemon-herb-chicken',
    title: 'Lemon Herb Chicken',
    date: '2026-05-03',
    categories: ['chicken'],
    totalMinutes: 30,
    content: 'Ingredients: chicken, lemon, thyme.',
  }),

  makeRecipe({
    slug: 'coconut-chickpea-curry',
    title: 'Coconut Chickpea Curry',
    date: '2026-05-02',
    categories: ['meatless'],
    totalMinutes: 25,
    content: 'Ingredients: coconut milk, chickpeas, cumin.',
  }),

  makeRecipe({
    slug: 'garlic-shrimp-pasta',
    title: 'Garlic Shrimp Pasta',
    date: '2026-05-02',
    categories: ['seafood', 'pasta-grains'],
    totalMinutes: 25,
    content: 'Ingredients: shrimp, garlic, pasta.',
  }),

  makeRecipe({
    slug: 'tomato-basil-pasta',
    title: 'Tomato Basil Pasta',
    date: '2026-05-01',
    categories: ['meatless', 'pasta-grains'],
    totalMinutes: 30,
    content: 'Ingredients: tomatoes, basil, pasta.',
  }),

  makeRecipe({
    slug: 'slow-braised-beef',
    title: 'Slow Braised Beef',
    date: '2026-04-30',
    categories: ['meat'],
    totalMinutes: 180,
    content: 'Ingredients: beef, rosemary, onions.',
  }),

  makeRecipe({
    slug: 'garden-vegetable-soup',
    title: 'Garden Vegetable Soup',
    date: '2026-04-29',
    categories: ['meatless', 'soups-stews'],
    totalMinutes: null,
    content: 'Ingredients: carrot, celery, potatoes.',
  }),

  makeRecipe({
    slug: 'cafe-spiced-lentils',
    title: 'Café-Spiced Lentils',
    date: '2026-04-28',
    excerpt: 'A fragrant and comforting lentil dish.',
    categories: ['meatless'],
    totalMinutes: 25,
    content: 'Ingredients: lentils, cardamom, cinnamon.',
  }),
];

export function getRecipeFixtures() {
  return structuredClone(recipes);
}
