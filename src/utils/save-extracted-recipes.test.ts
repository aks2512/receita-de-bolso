import {
  normalizeExtractedRecipe,
  saveExtractedRecipe,
  saveExtractedRecipes,
} from "./save-extracted-recipes";

jest.mock("@/requests/create-recipe", () => ({
  createRecipe: jest.fn(),
}));

const validRecipe = {
  image: "file://bolo.jpg",
  name: " Bolo de cenoura ",
  description: " Bolo fofinho com cobertura. ",
  time: 45,
  category: "cakes",
  ingredients: [{ description: " 3 cenouras " }, { description: "" }],
  steps: [" Bata os ingredientes. ", { description: "Asse por 40 minutos." }],
};

describe("save extracted recipes", () => {
  it("normalizes and saves a complete extracted recipe automatically", async () => {
    const create = jest.fn(async () => undefined);

    const saved = await saveExtractedRecipe(validRecipe, create);

    expect(saved).toMatchObject({
      name: "Bolo de cenoura",
      time: "45",
      category: { value: "cakes" },
      ingredients: [{ description: "3 cenouras" }],
      steps: [
        { description: "Bata os ingredientes." },
        { description: "Asse por 40 minutos." },
      ],
    });
    expect(create).toHaveBeenCalledWith(saved);
  });

  it("does not save an incomplete extracted recipe", async () => {
    const create = jest.fn(async () => undefined);

    await expect(
      saveExtractedRecipe(
        { ...validRecipe, category: "unknown", ingredients: [] },
        create,
      ),
    ).rejects.toBeTruthy();
    expect(create).not.toHaveBeenCalled();
    expect(() => normalizeExtractedRecipe(undefined)).toThrow();
  });

  it("saves valid recipes from a batch and reports failures", async () => {
    const create = jest.fn(async (recipe) => {
      if (recipe.name === "Receita que falha") {
        throw new Error("database error");
      }
    });

    const result = await saveExtractedRecipes(
      [
        validRecipe,
        { ...validRecipe, name: "Receita que falha" },
        { ...validRecipe, name: "Bolo de chocolate", category: "desserts" },
        { name: "Incompleta" },
      ],
      create,
    );

    expect(result.saved.map((recipe) => recipe.name)).toEqual([
      "Bolo de cenoura",
      "Bolo de chocolate",
    ]);
    expect(result.failed).toHaveLength(2);
  });
});
