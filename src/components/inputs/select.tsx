import { Spacing } from "@/constants/theme";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { Option } from "@/types/option";
import React from "react";
import { Controller } from "react-hook-form";
import { StyleSheet } from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { ThemedText } from "../themed-text";
import { ThemedView } from "../themed-view";

type Props = {
  control: any;
  name: string;
  label?: string;
  placeholder: string;
  description?: string;
  options: Option[];
};

export default function Select({
  control,
  name,
  label,
  description,
  options,
  placeholder,
}: Props) {
  const colors = useThemeColors();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <ThemedView style={styles.container}>
          <ThemedView style={styles.label_container}>
            {label && <ThemedText themeColor="terciary">{label}</ThemedText>}
            {description && (
              <ThemedText type="small" themeColor="quaternary">
                {description}
              </ThemedText>
            )}
          </ThemedView>
          <Dropdown
            style={[
              styles.dropdown,
              {
                borderColor: colors.quaternary,
                backgroundColor: colors.background,
              },
            ]}
            placeholderStyle={[
              styles.placeholder_text,
              { color: colors.quinary },
            ]}
            selectedTextStyle={[
              styles.selected_text,
              { color: colors.terciary },
            ]}
            iconColor={colors.terciary}
            containerStyle={[
              styles.menu,
              {
                borderColor: colors.quaternary,
                backgroundColor: colors.background,
              },
            ]}
            data={options}
            maxHeight={300}
            labelField="label"
            valueField="value"
            placeholder={placeholder}
            // O valor guardado no formulário pode ser o objeto da opção
            // ({ label, value } ou { labelKey, value }, como vem do banco)
            // ou só o value. O Dropdown compara pelo valueField, então
            // passamos sempre o value para a opção salva aparecer na edição.
            value={field.value?.value ?? field.value}
            onChange={field.onChange}
            renderItem={(item) => {
              const isSelected =
                item.value === (field.value?.value ?? field.value);

              return (
                <ThemedView
                  style={[
                    styles.item,
                    {
                      backgroundColor: isSelected
                        ? colors.secondary
                        : colors.background,
                    },
                  ]}
                >
                  <ThemedText
                    style={[
                      styles.item_text,
                      {
                        color: colors.terciary,
                        fontWeight: isSelected ? "600" : "300",
                      },
                    ]}
                  >
                    {item.label}
                  </ThemedText>
                </ThemedView>
              );
            }}
          />
          {error?.message && (
            <ThemedText type="small" themeColor="warning">
              {error.message}
            </ThemedText>
          )}
        </ThemedView>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    flexDirection: "column",
    gap: Spacing.two,
  },
  label_container: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  dropdown: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.three,
  },
  menu: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    shadowColor: "transparent",
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
    marginTop: 6,
    padding: 0,
    gap: 0,
    overflow: "hidden",
  },
  placeholder_text: {
    fontSize: 14,
    fontWeight: 300,
  },
  item: {
    paddingHorizontal: Spacing.two,
  },
  item_text: {
    fontSize: 14,
    fontWeight: 300,
  },
  selected_text: {
    fontSize: 14,
    fontWeight: 300,
  },
  input_search: {
    height: 40,
    fontSize: 14,
    fontWeight: 300,
  },
});
