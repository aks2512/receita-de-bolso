import { MaxContentWidth, Spacing } from "@/constants/theme";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { useTranslation } from "@/i18n/useTranslation";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
} from "react-native";
import { ThemedButton } from "./themed-button";
import { ThemedText } from "./themed-text";
import { ThemedView } from "./themed-view";

type Props = {
  visible: boolean;
  onClose: () => void;
  onManual: () => void;
  onPhotos: (photoUris: string[]) => void;
};

export function AddRecipeModal({
  visible,
  onClose,
  onManual,
  onPhotos,
}: Props) {
  const colors = useThemeColors();
  const { t } = useTranslation();
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [photoUris, setPhotoUris] = useState<string[]>([]);

  useEffect(() => {
    if (!visible) {
      setShowPhotoOptions(false);
      setPhotoUris([]);
    }
  }, [visible]);

  const addPhotos = (uris: string[]) => {
    setPhotoUris((current) => [...current, ...uris]);
  };

  const pickFromLibrary = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert(t("permission_needed"), t("permission_gallery"));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      addPhotos(result.assets.map((asset) => asset.uri));
    }
  };

  const pickFromCamera = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert(t("permission_needed"), t("permission_camera"));
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      addPhotos(result.assets.map((asset) => asset.uri));
    }
  };

  const removePhoto = (index: number) => {
    setPhotoUris((current) =>
      current.filter((_, photoIndex) => photoIndex !== index),
    );
  };

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <ThemedView style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel={t("cancel")}
          accessibilityRole="button"
        />
        <ThemedView
          style={[styles.card, { backgroundColor: colors.background }]}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            <ThemedText type="subtitle" themeColor="terciary">
              {t("add_recipe_title")}
            </ThemedText>
            <ThemedText type="small" themeColor="quaternary">
              {t("add_recipe_question")}
            </ThemedText>

            <Pressable
              style={[
                styles.option,
                { backgroundColor: colors.secondary },
              ]}
              onPress={onManual}
              accessibilityLabel={t("add_recipe_manual")}
              accessibilityRole="button"
              testID="add-recipe-manual"
            >
              <Image
                style={[styles.option_icon, { tintColor: colors.primary }]}
                source={require("@/assets/images/icons/recipe.svg")}
                alt={t("add_recipe_manual")}
              />
              <ThemedView
                style={[
                  styles.option_text,
                  { backgroundColor: colors.secondary },
                ]}
              >
                <ThemedText type="subtitle" themeColor="terciary">
                  {t("add_recipe_manual")}
                </ThemedText>
                <ThemedText type="small" themeColor="quaternary">
                  {t("add_recipe_manual_description")}
                </ThemedText>
              </ThemedView>
            </Pressable>

            <Pressable
              style={[
                styles.option,
                { backgroundColor: colors.secondary },
              ]}
              onPress={() => setShowPhotoOptions(true)}
              accessibilityLabel={t("add_recipe_photos")}
              accessibilityRole="button"
              testID="add-recipe-photos"
            >
              <Image
                style={[styles.option_icon, { tintColor: colors.primary }]}
                source={require("@/assets/images/icons/upload.svg")}
                alt={t("add_recipe_photos")}
              />
              <ThemedView
                style={[
                  styles.option_text,
                  { backgroundColor: colors.secondary },
                ]}
              >
                <ThemedText type="subtitle" themeColor="terciary">
                  {t("add_recipe_photos")}
                </ThemedText>
                <ThemedText type="small" themeColor="quaternary">
                  {t("add_recipe_photos_description")}
                </ThemedText>
              </ThemedView>
            </Pressable>

            {showPhotoOptions && (
              <ThemedView
                style={[
                  styles.photo_section,
                  { backgroundColor: colors.background },
                ]}
              >
                {photoUris.length > 0 && (
                  <>
                    <ThemedText type="small" themeColor="quaternary">
                      {`${photoUris.length} ${t("selected_photos")}`}
                    </ThemedText>
                    <ThemedView
                      style={[
                        styles.photo_grid,
                        { backgroundColor: colors.background },
                      ]}
                    >
                      {photoUris.map((uri, index) => (
                        <ThemedView
                          key={`${uri}-${index}`}
                          style={styles.photo_preview}
                        >
                          <Image
                            source={{ uri }}
                            style={styles.photo_image}
                            alt={t("add_recipe_photos")}
                          />
                          <Pressable
                            style={[
                              styles.remove_photo,
                              { backgroundColor: colors.warning },
                            ]}
                            onPress={() => removePhoto(index)}
                            accessibilityLabel={t("remove")}
                            accessibilityRole="button"
                            testID={`remove-photo-${index}`}
                          >
                            <Image
                              style={{ width: 16, height: 16 }}
                              source={require("@/assets/images/icons/trash.svg")}
                              alt={t("remove")}
                            />
                          </Pressable>
                        </ThemedView>
                      ))}
                    </ThemedView>
                  </>
                )}

                <ThemedView
                  style={[
                    styles.photo_actions,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <ThemedButton
                    style={styles.photo_action}
                    onPress={pickFromCamera}
                    testID="take-recipe-photo"
                  >
                    {t("take_photo")}
                  </ThemedButton>
                  <ThemedButton
                    style={styles.photo_action}
                    themeColor="terciary"
                    onPress={pickFromLibrary}
                    testID="choose-recipe-photos"
                  >
                    {t("choose_photos")}
                  </ThemedButton>
                </ThemedView>

                {photoUris.length > 0 && (
                  <ThemedButton
                    onPress={() => onPhotos(photoUris)}
                    testID="extract-recipe-photos"
                  >
                    {t("extract_recipe")}
                  </ThemedButton>
                )}
              </ThemedView>
            )}

            <Pressable
              style={styles.cancel}
              onPress={onClose}
              accessibilityLabel={t("cancel")}
              accessibilityRole="button"
              testID="add-recipe-cancel"
            >
              <ThemedText
                type="subtitle"
                themeColor="quaternary"
                style={styles.cancel_text}
              >
                {t("cancel")}
              </ThemedText>
            </Pressable>
          </ScrollView>
        </ThemedView>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.four,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  card: {
    width: "100%",
    maxWidth: MaxContentWidth,
    maxHeight: "90%",
    borderRadius: Spacing.three,
    padding: Spacing.four,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  content: {
    gap: Spacing.three,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.two,
  },
  option_icon: {
    width: 32,
    height: 32,
  },
  option_text: {
    flex: 1,
    gap: Spacing.half,
  },
  photo_section: {
    gap: Spacing.three,
  },
  photo_grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.two,
  },
  photo_preview: {
    width: 80,
    height: 80,
    borderRadius: Spacing.two,
    overflow: "hidden",
    position: "relative",
  },
  photo_image: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  remove_photo: {
    position: "absolute",
    top: Spacing.one,
    right: Spacing.one,
    padding: Spacing.one,
    borderRadius: Spacing.two,
  },
  photo_actions: {
    flexDirection: "row",
    gap: Spacing.two,
  },
  photo_action: {
    flex: 1,
  },
  cancel: {
    alignItems: "center",
    paddingVertical: Spacing.two,
  },
  cancel_text: {
    flex: 0,
    textAlign: "center",
  },
});
