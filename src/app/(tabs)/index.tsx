import { Alert, Platform, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AddRecipeModal } from "@/components/add-recipe-modal";
import { Categories } from "@/components/categories";
import { Header } from "@/components/header";
import { SearchInput } from "@/components/inputs/search-input";
import { LoadingOverlay } from "@/components/loading-overlay";
import { Recipes } from "@/components/recipes";
import { ThemedButton } from "@/components/themed-button";
import { ThemedView } from "@/components/themed-view";
import { RECIPE_CATEGORIES } from "@/constants/categories";
import { MaxContentWidth, Spacing } from "@/constants/theme";
import { useDebounce } from "@/hooks/use-debounce";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { translations } from "@/i18n/translations";
import { useTranslation } from "@/i18n/useTranslation";
import { useGetRecipes } from "@/requests/get-recipe";
import { processSharedImages } from "@/utils/extract-image-recipe";
import { saveExtractedRecipes } from "@/utils/save-extracted-recipes";
import { useQueryClient } from "@tanstack/react-query";
import { ISearchForm, SearchSchema } from "@/validations/search-schema";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";

export default function HomeScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const colors = useThemeColors();
  const { control, watch } = useForm<ISearchForm>({
    mode: "onChange",
    resolver: yupResolver(SearchSchema),
    defaultValues: {
      search: "",
    },
  });

  const { t } = useTranslation();
  const searchValue = watch("search");
  const debouncedSearchValue = useDebounce(searchValue, 600);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [addRecipeModalVisible, setAddRecipeModalVisible] = useState(false);
  const [isRegisteringRecipe, setIsRegisteringRecipe] = useState(false);

  const categories = RECIPE_CATEGORIES.map((category) => ({
    ...category,
    text: t(category.textKey as keyof typeof translations.pt),
  }));

  const { data: recipes, isPending } = useGetRecipes({
    search: debouncedSearchValue,
    selectedCategory,
  });

  const handleCategory = (value: string) => {
    setSelectedCategory(value);
  };

  const handlePhotos = async (photoUris: string[]) => {
    setAddRecipeModalVisible(false);
    setIsRegisteringRecipe(true);

    try {
      const extractedRecipes = await processSharedImages(photoUris, {
        showErrorAlert: false,
      });
      const { saved, failed } = await saveExtractedRecipes(
        extractedRecipes ?? [],
      );

      if (saved.length === 0) {
        throw new Error("Nenhuma receita foi cadastrada.");
      }

      await queryClient.invalidateQueries({ queryKey: ["get-recipes"] });
      Alert.alert(
        saved.length === 1
          ? t("success_recipe_registered")
          : t("success_recipes_registered").replace(
              "{count}",
              String(saved.length),
            ),
        [
          saved.map((recipe) => recipe.name).join("\n"),
          failed.length > 0
            ? t("error_some_recipes_register").replace(
                "{count}",
                String(failed.length),
              )
            : "",
        ]
          .filter(Boolean)
          .join("\n\n"),
      );
    } catch (error) {
      console.error("Erro ao cadastrar receita por fotos:", error);
      Alert.alert(t("error_recipe_register"), t("error_recipe_register"), [
        { text: t("cancel"), style: "cancel" },
        {
          text: t("try_again"),
          onPress: () => {
            void handlePhotos(photoUris);
          },
        },
      ]);
    } finally {
      setIsRegisteringRecipe(false);
    }
  };

  return !isPending ? (
    <ThemedView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scroll_view}
          contentContainerStyle={styles.scroll_content}
          showsVerticalScrollIndicator={false}
        >
          <ThemedView
            style={[styles.main, { backgroundColor: colors.background }]}
          >
            <Header name={t("home")} />
            <ThemedButton
              image={require("@/assets/images/icons/recipe.svg")}
              onPress={() => setAddRecipeModalVisible(true)}
            >
              {t("add_recipe")}
            </ThemedButton>
            <SearchInput
              name="search"
              control={control}
              placeholder={t("search_recipe")}
            />

            <Categories
              categories={categories}
              selected={selectedCategory}
              onChange={handleCategory}
            />
            <Recipes recipes={recipes} />
            <LoadingOverlay
              visible={isRegisteringRecipe}
              message={t("registering_recipe")}
            />
            <AddRecipeModal
              visible={addRecipeModalVisible}
              onClose={() => setAddRecipeModalVisible(false)}
              onManual={() => {
                setAddRecipeModalVisible(false);
                router.replace("/new-recipe");
              }}
              onPhotos={(photoUris) => {
                void handlePhotos(photoUris);
              }}
            />
          </ThemedView>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  ) : null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    ...Platform.select({
      web: {
        paddingTop: 100,
      },
    }),
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    alignItems: "center",
    maxWidth: MaxContentWidth,
  },
  scroll_view: {
    width: "100%",
  },
  scroll_content: {},
  main: {
    alignItems: "stretch",
    justifyContent: "flex-start",
    flex: 1,
    gap: Spacing.four,
    width: "100%",
  },
  button: {
    borderRadius: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.two,
    flex: 1,
  },
});
