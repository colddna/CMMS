import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

// What a photo request ends with: a picture's address to save, a message
// to show, or null when the person backed out without choosing.
export type PhotoResult = { uri: string } | { error: string } | null;

const IS_WEB = Platform.OS === "web";

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  // Square crop, to match the round-cornered picture on the screens.
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.6,
  // In the browser the picker's address only lasts until the page
  // reloads, so ask for the picture's data itself and save that instead.
  base64: IS_WEB,
};

// Browser storage is small (about 5 MB for everything), so very large
// photos can't be kept there.
const MAX_WEB_PHOTO_LENGTH = 1_500_000;

function toPhotoResult(result: ImagePicker.ImagePickerResult): PhotoResult {
  if (result.canceled) return null;
  const asset = result.assets[0];

  if (IS_WEB) {
    if (!asset.base64) return { error: "Couldn't read that photo." };
    const dataUri = `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`;
    if (dataUri.length > MAX_WEB_PHOTO_LENGTH) {
      return {
        error: "That photo is too large to save here. Try a smaller one.",
      };
    }
    return { uri: dataUri };
  }

  return { uri: asset.uri };
}

// Opens the camera. On phones it asks for camera access first.
export async function takePhoto(): Promise<PhotoResult> {
  try {
    if (!IS_WEB) {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        return {
          error:
            "Camera access is off. Turn it on in your phone's Settings app to take a photo.",
        };
      }
    }
    return toPhotoResult(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  } catch (error) {
    console.warn("Couldn't take a photo:", error);
    return { error: "Couldn't open the camera." };
  }
}

// Opens the photo gallery (no permission needed for this).
export async function choosePhoto(): Promise<PhotoResult> {
  try {
    return toPhotoResult(
      await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS),
    );
  } catch (error) {
    console.warn("Couldn't choose a photo:", error);
    return { error: "Couldn't open your photos." };
  }
}
