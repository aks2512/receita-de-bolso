import { parseExtractedRecipesResponse } from "./extract-image-recipe";
import { saveExtractedRecipes } from "./save-extracted-recipes";

jest.mock("@google/genai", () => ({
  GoogleGenAI: jest.fn(),
}));

jest.mock("expo-file-system", () => ({
  File: jest.fn(),
}));

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
}));

jest.mock("@/requests/create-recipe", () => ({
  createRecipe: jest.fn(),
}));

const recipe = (name: string, imageIndex: number) => ({
  imageIndex,
  name,
  description: null,
  time: 30,
  category: "cakes",
  ingredients: [{ description: "2 xícaras de farinha" }],
  steps: [{ description: "Misture e asse." }],
});

describe("parse extracted recipes response", () => {
  it("returns two recipes from two photos and saves both", async () => {
    const extracted = parseExtractedRecipesResponse(
      JSON.stringify({
        recipes: [recipe("Bolo de cenoura", 0), recipe("Bolo de chocolate", 1)],
      }),
      ["file://cenoura.jpg", "file://chocolate.jpg"],
    );

    expect(extracted.map((item) => item.name)).toEqual([
      "Bolo de cenoura",
      "Bolo de chocolate",
    ]);
    expect(extracted.map((item) => item.image)).toEqual([
      "file://cenoura.jpg",
      "file://chocolate.jpg",
    ]);

    const create = jest.fn(async () => undefined);
    const result = await saveExtractedRecipes(extracted, create);

    expect(result.saved.map((item) => item.name)).toEqual([
      "Bolo de cenoura",
      "Bolo de chocolate",
    ]);
    expect(result.failed).toHaveLength(0);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("keeps pages of the same recipe as a single recipe", () => {
    const extracted = parseExtractedRecipesResponse(
      JSON.stringify({ recipes: [recipe("Bolo de cenoura", 0)] }),
      ["file://pagina-1.jpg", "file://pagina-2.jpg"],
    );

    expect(extracted).toHaveLength(1);
    expect(extracted[0].image).toBe("file://pagina-1.jpg");
  });

  it("still accepts a legacy single-recipe response", () => {
    const extracted = parseExtractedRecipesResponse(
      JSON.stringify(recipe("Bolo de cenoura", 0)),
      ["file://bolo.jpg"],
    );

    expect(extracted).toHaveLength(1);
    expect(extracted[0].name).toBe("Bolo de cenoura");
  });
});
