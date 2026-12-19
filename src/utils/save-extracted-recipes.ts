import { RECIPE_CATEGORIES_OPTIONS } from "@/constants/categories";
import { createRecipe } from "@/requests/create-recipe";
import { Option } from "@/types/option";
import { IRecipeForm, RecipeSchema } from "@/validations/recipe-schema";

export type ExtractedRecipe = Omit<
  Partial<IRecipeForm>,
  "category" | "ingredients" | "steps" | "time"
> & {
  category?: string | Option;
  ingredients?: ({ description?: string } | string)[];
  steps?: ({ description?: string } | string)[];
  time?: string | number | null;
};

type CreateRecipe = (form: IRecipeForm) => Promise<void>;

const cleanText = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

const cleanList = (items?: ({ description?: string } | string)[]) =>
  (items ?? [])
    .map((item) =>
      cleanText(typeof item === "string" ? item : item?.description),
    )
    .filter(Boolean)
    .map((description) => ({ description }));

const normalizeTime = (time?: string | number | null) => {
  const value = typeof time === "string" ? Number(time) : time;

  return typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
    ? String(Math.round(value))
    : undefined;
};

export function normalizeExtractedRecipe(
  extracted?: ExtractedRecipe | null,
): IRecipeForm {
  const categoryValue =
    typeof extracted?.category === "string"
      ? extracted.category
      : extracted?.category?.value;
  const category = RECIPE_CATEGORIES_OPTIONS.find(
    (option) => option.value === categoryValue,
  );
  const description = cleanText(extracted?.description).slice(0, 100).trim();

  const recipe: IRecipeForm = {
    image: cleanText(extracted?.image) || null,
    name: cleanText(extracted?.name),
    description: description || undefined,
    time: normalizeTime(extracted?.time),
    category: category
      ? { label: category.labelKey, value: category.value }
      : (undefined as unknown as Option),
    ingredients: cleanList(extracted?.ingredients),
    steps: cleanList(extracted?.steps),
  };

  return RecipeSchema.validateSync(recipe, {
    abortEarly: false,
    stripUnknown: true,
  }) as IRecipeForm;
}

export async function saveExtractedRecipes(
  extractedRecipes: (ExtractedRecipe | null | undefined)[],
  create: CreateRecipe = createRecipe,
) {
  const saved: IRecipeForm[] = [];
  const failed: { recipe?: ExtractedRecipe | null; error: unknown }[] = [];

  for (const extractedRecipe of extractedRecipes) {
    try {
      const recipe = normalizeExtractedRecipe(extractedRecipe);
      await create(recipe);
      saved.push(recipe);
    } catch (error) {
      failed.push({ recipe: extractedRecipe, error });
    }
  }

  return { saved, failed };
}

export async function saveExtractedRecipe(
  extractedRecipe?: ExtractedRecipe | null,
  create: CreateRecipe = createRecipe,
) {
  const recipe = normalizeExtractedRecipe(extractedRecipe);
  await create(recipe);
  return recipe;
}
