-- Covering indexes for foreign keys flagged by the Supabase performance advisor.
create index if not exists ingredient_allergens_allergen_idx on public.ingredient_allergens (allergen_id);
create index if not exists pantry_items_ingredient_idx on public.pantry_items (ingredient_id);
create index if not exists pantry_items_private_product_idx on public.pantry_items (private_product_id, user_id);
create index if not exists pantry_items_product_idx on public.pantry_items (product_id);
create index if not exists products_ingredient_idx on public.products (ingredient_id);
create index if not exists recipe_ingredients_ingredient_idx on public.recipe_ingredients (ingredient_id);
create index if not exists recipe_saves_recipe_idx on public.recipe_saves (recipe_id);
create index if not exists reports_recipe_idx on public.reports (recipe_id);
create index if not exists shopping_items_ingredient_idx on public.shopping_items (ingredient_id);
create index if not exists user_allergies_allergen_idx on public.user_allergies (allergen_id);
