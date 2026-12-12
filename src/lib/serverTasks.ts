// Talks to the tasks API in the first-server project (Express + MongoDB).
// These are that server's to-do tasks, not the maintenance tasks this app
// keeps on the phone (see tasks.ts).

// "localhost" is this computer only in a browser on this computer. On a
// phone, set EXPO_PUBLIC_API_URL to the computer's address, e.g.
// http://192.168.1.20:4000 (the server's CORS only matters in a browser).
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";

// Give up after this long, so a server that isn't running ends in the
// error state instead of spinning forever.
const TIMEOUT = 10000;

// One task, as GET /tasks sends it (only the fields shown here).
export type ServerTask = {
  _id: string;
  title: string;
  done: boolean;
  priority: "low" | "medium" | "high";
  dueDate?: string;
};

// The server answered 401: no token, a wrong one, or it expired (after
// an hour). The screen goes back to the login form.
export class NotLoggedInError extends Error {}

// fetch with a time limit. Throws if the server can't be reached.
async function request(path: string, init: RequestInit = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    return await fetch(`${API_URL}${path}`, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

// The server's { error: "..." } message, or a general one.
async function errorMessage(response: Response) {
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

// Logs in and returns the token to send with GET /tasks.
export async function logIn(email: string, password: string): Promise<string> {
  const response = await request("/login", {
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
  return body.token;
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

// Fetches the logged-in user's tasks.
export async function fetchServerTasks(token: string): Promise<ServerTask[]> {
  const response = await request("/tasks", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 401) {
    throw new NotLoggedInError(await errorMessage(response));
  }
  if (!response.ok) throw new Error(await errorMessage(response));
  return toTasks(await response.json());
}
