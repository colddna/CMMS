// Talks to the tasks API in the first-server project (Express + MongoDB).
// These are that server's to-do tasks, not the maintenance tasks this app
// keeps on the phone (see tasks.ts).

import { apiFetch, errorMessage, saveToken } from "@/lib/api";

// One task, as GET /tasks sends it (only the fields shown here).
export type ServerTask = {
  _id: string;
  title: string;
  done: boolean;
  priority: "low" | "medium" | "high";
  dueDate?: string;
  // Where the task's picture can be loaded from, once one is uploaded.
  imageUrl?: string;
};

// Logs in and saves the token, so apiFetch sends it from now on.
export async function logIn(email: string, password: string): Promise<void> {
  const response = await apiFetch("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error(await errorMessage(response));
  const body: unknown = await response.json();
  if (
    typeof body !== "object" ||
    body === null ||
    !("token" in body) ||
    typeof body.token !== "string"
  ) {
    throw new Error("The server didn't send a token.");
  }
  await saveToken(body.token);
}

// Creates an account (the server answers 201 with { id, email, name }).
// It doesn't return a token, so the user logs in afterwards. A 409 means
// the email is taken; other errors (400 for bad input, 429 for too many
// tries) are thrown with the server's message.
export async function signUp(
  name: string,
  email: string,
  password: string,
): Promise<void> {
  const response = await apiFetch("/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  if (response.status === 409) {
    throw new Error("An account with that email already exists.");
  }
  if (!response.ok) throw new Error(await errorMessage(response));
}

// The same checks POST /signup makes, with the same messages, so most
// mistakes are caught before sending. Returns the problem, or null.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;

export function checkSignUp(
  name: string,
  email: string,
  password: string,
): string | null {
  if (!name.trim() || !email.trim() || !password) {
    return "Email, password, and name are required";
  }
  if (!EMAIL_PATTERN.test(email.trim().toLowerCase())) {
    return "Email must be a valid email address";
  }
  if (password.length < MIN_PASSWORD) {
    return `Password must be at least ${MIN_PASSWORD} characters`;
  }
  return null;
}

// Keeps only entries with an id and a title.
function toTasks(value: unknown): ServerTask[] {
  if (!Array.isArray(value)) throw new Error("Tasks aren't a list.");
  return value.filter(
    (item): item is ServerTask =>
      typeof item === "object" &&
      item !== null &&
      typeof item._id === "string" &&
      typeof item.title === "string",
  );
}

// Deletes one of the logged-in user's tasks. A 404 means it's already
// gone (deleted somewhere else), which is what was wanted, so that
// counts as done. 403 (not yours) and other errors throw the server's
// message; a 401 sends the app to the login page (see apiFetch).
export async function deleteServerTask(id: string): Promise<void> {
  const response = await apiFetch(`/tasks/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (response.ok || response.status === 404) return;
  throw new Error(await errorMessage(response));
}

// Keeps a task only if it has an id and a title.
function toTask(value: unknown): ServerTask {
  const [task] = toTasks([value]);
  if (!task) throw new Error("The server sent a task in an unexpected shape.");
  return task;
}

// Fetches one of the logged-in user's tasks (GET /tasks/:id).
export async function fetchServerTask(id: string): Promise<ServerTask> {
  const response = await apiFetch(`/tasks/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error(await errorMessage(response));
  return toTask(await response.json());
}

// What the server accepts for a task image (see first-server's
// middleware/upload.js), so most problems show before uploading.
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// A picked image, as expo-image-picker describes it. On the web, `file`
// is the browser's File from the file input; on a phone there's only a
// uri, and fetch reads the file from it.
export type PickedImage = {
  uri: string;
  file?: File;
  fileName?: string | null;
  mimeType?: string;
  fileSize?: number;
};

// The problem with an image, or null if the server should accept it.
export function checkImage(image: PickedImage): string | null {
  const type = image.mimeType ?? image.file?.type;
  if (type && !IMAGE_TYPES.includes(type)) {
    return "File type not allowed: only PNG, JPEG or WebP images are accepted";
  }
  const size = image.fileSize ?? image.file?.size;
  if (size !== undefined && size > MAX_IMAGE_BYTES) {
    return "File too large: images must be 5 MB or smaller";
  }
  return null;
}

// Uploads a task's image (POST /tasks/:id/image, multipart/form-data
// with the file in the "image" field) and returns the updated task, with
// its new imageUrl. No Content-Type header is set: fetch sets it itself,
// with the boundary that separates the form's parts.
export async function uploadTaskImage(
  id: string,
  image: PickedImage,
): Promise<ServerTask> {
  const form = new FormData();
  if (image.file) {
    form.append("image", image.file);
  } else {
    // React Native's FormData takes { uri, name, type } for a file.
    const type = image.mimeType ?? "image/jpeg";
    const name = image.fileName ?? `photo.${type.split("/")[1]}`;
    form.append("image", { uri: image.uri, name, type } as unknown as Blob);
  }

  const response = await apiFetch(`/tasks/${encodeURIComponent(id)}/image`, {
    method: "POST",
    body: form,
  });
  if (!response.ok) throw new Error(await errorMessage(response));
  return toTask(await response.json());
}

// Fetches the logged-in user's tasks. On a 401, apiFetch has already
// sent the app to the login page.
export async function fetchServerTasks(): Promise<ServerTask[]> {
  const response = await apiFetch("/tasks");
  if (!response.ok) throw new Error(await errorMessage(response));
  return toTasks(await response.json());
}
