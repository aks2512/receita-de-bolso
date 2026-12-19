import { fireEvent, render, waitFor } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import React from "react";
import { AddRecipeModal } from "./add-recipe-modal";

jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({
    granted: true,
  })),
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: "file://foto-1.jpg" }, { uri: "file://foto-2.jpg" }],
  })),
  launchCameraAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: "file://foto-camera.jpg" }],
  })),
}));

describe("AddRecipeModal", () => {
  it("calls manual registration", () => {
    const onManual = jest.fn();
    const { getByTestId } = render(
      <AddRecipeModal
        visible
        onClose={jest.fn()}
        onManual={onManual}
        onPhotos={jest.fn()}
      />,
    );

    fireEvent.press(getByTestId("add-recipe-manual"));

    expect(onManual).toHaveBeenCalled();
  });

  it("selects multiple photos from gallery and camera", async () => {
    const onPhotos = jest.fn();
    const { getByTestId, getByText } = render(
      <AddRecipeModal
        visible
        onClose={jest.fn()}
        onManual={jest.fn()}
        onPhotos={onPhotos}
      />,
    );

    fireEvent.press(getByTestId("add-recipe-photos"));
    fireEvent.press(getByTestId("choose-recipe-photos"));

    await waitFor(() => {
      expect(getByText(/2 foto/)).toBeTruthy();
    });
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsMultipleSelection: true }),
    );

    fireEvent.press(getByTestId("take-recipe-photo"));

    await waitFor(() => {
      expect(getByText(/3 foto/)).toBeTruthy();
    });

    fireEvent.press(getByTestId("extract-recipe-photos"));

    expect(onPhotos).toHaveBeenCalledWith([
      "file://foto-1.jpg",
      "file://foto-2.jpg",
      "file://foto-camera.jpg",
    ]);
  });
});
