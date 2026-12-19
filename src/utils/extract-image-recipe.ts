import { GEMINI_MODEL } from "@/constants/gemini";
import type { ExtractedRecipe } from "./save-extracted-recipes";
import { GoogleGenAI } from "@google/genai";
import { File } from "expo-file-system";
import * as SecureStore from "expo-secure-store";
import { Alert } from "react-native";
import { STORAGE_KEYS } from "./storage-keys";

const getMimeType = (fileUri: string): string => {
  const extension = fileUri.split(".").pop()?.toLowerCase();

  switch (extension) {
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "heic":
    case "heif":
      return "image/heic";
    case "jpg":
    case "jpeg":
    default:
      return "image/jpeg";
  }
};

type ExtractedRecipeWithImageIndex = ExtractedRecipe & {
  imageIndex?: number | null;
  error?: string;
};

export const parseExtractedRecipesResponse = (
  responseText: string,
  fileUris: string[],
): ExtractedRecipe[] => {
  const cleanJsonString = responseText.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleanJsonString) as
    | ExtractedRecipeWithImageIndex
    | ExtractedRecipeWithImageIndex[]
    | { recipes?: ExtractedRecipeWithImageIndex[]; error?: string };

  if (!Array.isArray(parsed) && parsed.error) {
    throw new Error(
      "Não foi possível identificar uma receita completa nas fotos.",
    );
  }

  const recipes = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed.recipes)
      ? parsed.recipes
      : [parsed];

  if (recipes.length === 0) {
    throw new Error(
      "Não foi possível identificar uma receita completa nas fotos.",
    );
  }

  return recipes.map((recipe, index) => {
    const { imageIndex, ...recipeData } = recipe;
    delete recipeData.error;
    const sourceImage =
      typeof imageIndex === "number" && fileUris[imageIndex]
        ? fileUris[imageIndex]
        : (fileUris[index] ?? fileUris[0] ?? null);

    return {
      ...recipeData,
      image: recipeData.image ?? sourceImage,
    };
  });
};

export const processSharedImages = async (
  fileUris: string[],
  options?: { showErrorAlert?: boolean },
) => {
  try {
    const savedKey = await SecureStore.getItemAsync(STORAGE_KEYS.gemini_key);

    if (!savedKey) {
      if (options?.showErrorAlert !== false) {
        Alert.alert("Erro", "Não há API key salva!");
      }
      return undefined;
    }

    const imageParts = await Promise.all(
      fileUris.map(async (fileUri) => {
        const file = new File(fileUri);
        const base64Data = await file.base64();

        if (!base64Data) {
          throw new Error("Não foi possível ler os dados da imagem.");
        }

        return {
          inlineData: {
            data: base64Data,
            mimeType: getMimeType(fileUri),
          },
        };
      }),
    );

    const ai = new GoogleGenAI({ apiKey: savedKey });

    const prompt = `
      Você é um digitalizador estruturado de receitas culinárias.

      TAREFA:
      Analise a imagem ou as imagens fornecidas e extraia somente os dados visíveis em português do Brasil. As imagens podem mostrar receitas diferentes ou partes/páginas da mesma receita: se forem receitas diferentes, retorne cada uma separadamente; se forem partes da mesma receita, combine os dados em uma única receita, sem duplicar ingredientes ou passos. Retorne APENAS um objeto JSON válido, seguindo exatamente o schema abaixo.

      SCHEMA (respeite tipos e chaves exatamente):
      {
        "recipes": [
          {
        "imageIndex": integer | null, // Índice, começando em 0, da primeira imagem onde esta receita aparece, ou null se não souber
        "name": string,              // Nome claro e específico da receita
        "description": string | null, // Resumo visível em 1 frase, máx. 100 caracteres, ou null se não estiver visível
        "time": integer | null,      // Tempo total visível em minutos, número inteiro puro (ex: 60, 30), ou null se não estiver visível. Nunca string, nunca unidade de texto.
        "category": string,          // Uma destas categorias: salads, soups, pastas, breads, asian, cakes, cookies, desserts, drinks
        "ingredients": [
          { "description": string }  // Ex: "200g de açúcar", "2 colheres de sopa de sal"
        ],
        "steps": [
          { "description": string }  // Uma instrução por passo, em ordem sequencial
        ]
          }
        ]
      }

      REGRAS DE FORMATAÇÃO:
      1. Responda SOMENTE com o JSON puro — sem texto antes ou depois, sem markdown, sem json, sem comentários.
      2. O JSON deve ser válido (aspas duplas, sem vírgulas sobrando, sem campos extras, sem campos ausentes).
      3. "time" deve ser um número inteiro (int) ou null quando o tempo não estiver visível. Nunca estime o tempo.
      4. "category" deve ser exatamente uma das categorias listadas no schema, escolhida pelo tipo da receita extraída.
      5. "ingredients" e "steps" devem conter somente itens visíveis nas imagens.
      6. Inclua em "recipes" todas as receitas completas e legíveis encontradas, uma entrada por receita distinta.

      REGRA PARA IMAGENS AMBÍGUAS OU BORRADAS:
      Não invente nome, ingredientes, passos, tempo ou outros dados que não estejam visíveis. Se as imagens não mostrarem nenhuma receita completa e legível, com nome, ingredientes e modo de preparo, retorne somente {"error":"receita_incompleta"}. Se houver receitas completas e outras incompletas, retorne somente as completas.

      Retorne agora apenas o objeto JSON.
    `;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ text: prompt }, ...imageParts],
      config: {
        responseMimeType: "application/json",
      },
    });

    const responseText = response.text;

    if (!responseText || responseText.trim() === "") {
      throw new Error("A IA retornou uma resposta vazia.");
    }

    const recipesData = parseExtractedRecipesResponse(responseText, fileUris);
    console.log("Dados estruturados com sucesso pela IA:", recipesData);

    return recipesData;
  } catch (error: any) {
    console.error("Erro no processSharedImages:", error?.message || error);
    if (options?.showErrorAlert !== false) {
      Alert.alert(
        "Erro",
        `Não foi possível extrair os dados das fotos.\n${error?.message ?? ""}`,
      );
    }
    return undefined;
  }
};

export const processSharedImage = async (fileUri: string) => {
  const recipes = await processSharedImages([fileUri]);
  return recipes?.[0];
};
