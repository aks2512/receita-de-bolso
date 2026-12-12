import { GEMINI_MODEL } from "@/constants/gemini";
import { IRecipeForm } from "@/validations/recipe-schema";
import { GoogleGenAI } from "@google/genai";
import * as SecureStore from "expo-secure-store";
import { Alert } from "react-native";
import { STORAGE_KEYS } from "./storage-keys";

export const processSharedLink = async (videoUrl: string) => {
  try {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const match = videoUrl.match(urlRegex);
    const cleanUrl = match ? match[0] : videoUrl;

    const savedKey = await SecureStore.getItemAsync(STORAGE_KEYS.gemini_key);

    if (!savedKey) {
      Alert.alert("Erro", "Não há API key salva!");
      return undefined;
    }

    const ai = new GoogleGenAI({ apiKey: savedKey });

    const prompt = `
      Você é um extrator especializado em transformar vídeos do YouTube em receitas culinárias estruturadas em JSON.

      ENTRADA
      Você receberá a transcrição, a descrição e os metadados (título, tags, etc.) de um vídeo do YouTube.

      TAREFA
      Analise todo o conteúdo fornecido e produza uma receita estruturada, mesmo que as informações estejam incompletas, implícitas ou espalhadas entre transcrição/descrição.

      REGRAS DE SAÍDA (OBRIGATÓRIAS)
      - Responda APENAS com um objeto JSON válido, em português do Brasil.
      - Não inclua nenhum texto antes ou depois do JSON.
      - Não use marcação markdown.
      - Não inclua comentários, explicações ou notas.
      - O JSON deve ser válido: aspas duplas, sem vírgulas sobrando, sem valores nulos.
      - Nenhum campo pode ficar vazio, nulo ou ausente.

      ESTRUTURA EXATA A SER GERADA
      {
        "name": string,
        "description": string,
        "time": integer,
        "ingredients": [ { "description": string } ],
        "steps": [ { "description": string } ]
      }

      ESPECIFICAÇÃO DOS CAMPOS
      - "name": nome curto e claro da receita (máx. 60 caracteres), sem emojis.
      - "description": resumo do prato em uma frase (máx. 100 caracteres).
      - "time": tempo total estimado em minutos, número inteiro puro (sem "min", "h" ou texto).
        - Se o vídeo mencionar tempo de preparo + cozimento, some tudo.
        - Se não houver tempo explícito, estime um valor plausível com base no tipo de prato.
      - "ingredients": lista com pelo menos 3 itens.
        - Cada item deve conter quantidade + unidade + nome do ingrediente (ex: "200g de açúcar", "2 colheres de sopa de sal", "1 unidade de cebola picada").
        - Se a quantidade não for mencionada, estime uma quantidade razoável em vez de omitir.
      - "steps": lista com pelo menos 3 itens, em ordem sequencial lógica.
        - Cada passo deve começar com um verbo de ação (ex: "Misture...", "Asse...", "Corte...").
        - Textos curtos e diretos (máx. 1-2 frases por passo).

      REGRA PARA VÍDEOS SEM RECEITA
      Se o conteúdo não for sobre culinária, crie uma receita fictícia plausível e coerente, inspirada no título ou tema do vídeo. Nunca retorne o JSON vazio, incompleto ou com campos genéricos como "N/A".

      VALIDAÇÃO FINAL (antes de responder)
      Confira mentalmente que:
      1. O JSON é sintaticamente válido.
      2. Todos os campos estão preenchidos com dados reais (não vazios).
      3. Não há texto fora do JSON.
    `;

    // A URL do vídeo é enviada como fileData, uma part separada do texto.
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          fileData: {
            fileUri: cleanUrl,
            mimeType: "video/*",
          },
        },
        { text: prompt },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    // No novo SDK, response.text já vem pronto (propriedade, não função)
    const responseText = response.text;

    if (!responseText || responseText.trim() === "") {
      throw new Error("A IA retornou um texto completamente vazio.");
    }

    const cleanJsonString = responseText.replace(/```json|```/g, "").trim();

    const recipeData = JSON.parse(cleanJsonString);
    Alert.alert("Sucesso", "Dados gerados com sucesso!");

    return recipeData as Partial<IRecipeForm>;
  } catch (error: any) {
    console.error(
      "Erro real na chamada nativa do Gemini:",
      error?.message || error,
    );
    Alert.alert(
      "Erro",
      `Não foi possível analisar o link enviado.\n${error?.message ?? ""}`,
    );
    return undefined;
  }
};
