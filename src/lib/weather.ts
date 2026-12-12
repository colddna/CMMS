import { apiFetch, errorMessage } from "@/lib/api";

// What the server's GET /api/weather sends back. The server calls
// OpenWeatherMap with its own key (in its .env), so the app never sees
// the key and never calls OpenWeatherMap itself.
export type Weather = {
  city: string;
  // In °C: the server asks for metric units.
  temp: number;
  description: string;
};

// Fetches the weather for a city from our server. Throws with the
// server's message ("City not found", "Weather service unavailable"…)
// if it answers with an error, or if it can't be reached.
export async function fetchWeather(city: string): Promise<Weather> {
  const params = new URLSearchParams({ city: city.trim() });
  const response = await apiFetch(`/api/weather?${params}`);
  if (!response.ok) throw new Error(await errorMessage(response));

  const body: unknown = await response.json();
  if (
    typeof body !== "object" ||
    body === null ||
    !("city" in body && typeof body.city === "string") ||
    !("temp" in body && typeof body.temp === "number") ||
    !("description" in body && typeof body.description === "string")
  ) {
    throw new Error("The server sent weather in an unexpected shape.");
  }
  return { city: body.city, temp: body.temp, description: body.description };
}
