import { Directory, File, Paths } from "expo-file-system";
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

// On phones the picker leaves the photo in temporary storage, which the
// phone may clear. Photos are copied into this folder in the app's
// permanent storage instead.
function photoFolder() {
  return new Directory(Paths.document, "equipment-photos");
}

async function keepPermanently(tempUri: string): Promise<string> {
  const folder = photoFolder();
  folder.create({ intermediates: true, idempotent: true });
  const source = new File(tempUri);
  const extension = source.name.includes(".")
    ? source.name.slice(source.name.lastIndexOf("."))
    : ".jpg";
  const saved = new File(
    folder,
    `photo-${Date.now().toString(36)}${extension}`,
  );
  await source.copy(saved);
  return saved.uri;
}

// Deletes a photo the app saved, once it's replaced or its equipment is
// removed. Leaves web photos and anything outside the folder alone.
export function deletePhoto(uri: string | undefined) {
  if (IS_WEB || !uri || !uri.startsWith(photoFolder().uri)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn("Couldn't delete an old photo:", error);
  }
}

// Deletes every photo the app saved (used by "Delete all data").
export function deleteAllPhotos() {
  if (IS_WEB) return; // web photos live inside the equipment list
  try {
    const folder = photoFolder();
    if (folder.exists) folder.delete();
  } catch (error) {
    console.warn("Couldn't delete the saved photos:", error);
  }
}

async function toPhotoResult(
  result: ImagePicker.ImagePickerResult,
): Promise<PhotoResult> {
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

  try {
    return { uri: await keepPermanently(asset.uri) };
  } catch (error) {
    console.warn("Couldn't save the photo:", error);
    return { error: "Couldn't save that photo. Please try again." };
  }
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
