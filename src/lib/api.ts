import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

// The first-server API (Express + MongoDB). "localhost" is this computer
// only in a browser on this computer; on a phone, set EXPO_PUBLIC_API_URL
// to the computer's address, e.g. http://192.168.1.20:4000.
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";

// Give up after this long, so a server that isn't running ends in an
// error instead of spinning forever.
const TIMEOUT = 10000;

// The login token. AsyncStorage is localStorage in a browser and the
// phone's app storage on a phone, so one key works on both.
const TOKEN_KEY = "authToken";

export function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string): Promise<void> {
  return AsyncStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): Promise<void> {
  return AsyncStorage.removeItem(TOKEN_KEY);
}

// fetch for the API: puts the base URL in front of the path, adds
// "Authorization: Bearer <token>" when there's a saved token, and gives
// up after TIMEOUT. Throws if the server can't be reached; any answer,
// errors included, comes back as the Response.
//
// A 401 on a request that sent a token means the login has run out (or
// was refused), so the token is forgotten and the app goes to the login
// page. A 401 without a token (a wrong password on /login) is left to
// the caller, so the login form can say so and keep what was typed.
export async function apiFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = await getToken();
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      signal: options.signal ?? controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 401 && token) {
    await clearToken();
    router.replace({ pathname: "/login", params: { expired: "1" } });
  }
  return response;
}

// The server's { error: "..." } message, or a general one.
export async function errorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof body.error === "string"
    ) {
      return body.error;
    }
  } catch {
    // Not JSON; fall through.
  }
  return `Server answered ${response.status}`;
}

// Turns a thrown fetch error into something to show the user.
export function describeError(error: unknown): string {
  if (error instanceof Error && error.name === "AbortError") {
    return "The server took too long to answer.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}
