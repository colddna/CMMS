import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { describeError } from "@/lib/api";
import { fetchWeather, type Weather } from "@/lib/weather";

const AMBER = "#FCBA28";
const RED = "#F87171";

// Where the last lookup is up to. "idle" is before the first one.
type Status = "idle" | "loading" | "error" | "ready";

// A small weather lookup for the Settings page: type a city, press Get
// weather, and it shows the temperature and description from our
// server's /api/weather route.
export default function WeatherCard() {
  const [city, setCity] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [weather, setWeather] = useState<Weather | null>(null);
  const [errorText, setErrorText] = useState("");

  const canSubmit = status !== "loading" && city.trim() !== "";

  async function lookUp() {
    if (!canSubmit) return;
    setStatus("loading");
    try {
      setWeather(await fetchWeather(city));
      setStatus("ready");
    } catch (error) {
      setErrorText(describeError(error));
      setStatus("error");
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Weather</Text>

      <View style={styles.inputRow}>
        <TextInput
          value={city}
          onChangeText={setCity}
          onSubmitEditing={lookUp}
          placeholder="City, e.g. London"
          placeholderTextColor="#6B6B6B"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="City"
          style={styles.input}
        />
        <Pressable
          onPress={lookUp}
          disabled={!canSubmit}
          accessibilityRole="button"
          accessibilityLabel="Get weather"
          accessibilityState={{ disabled: !canSubmit }}
          style={({ pressed }) => [
            styles.button,
            (pressed || !canSubmit) && styles.dimmed,
          ]}
        >
          <Text style={styles.buttonText}>Get weather</Text>
        </Pressable>
      </View>

      {/* The result area: loading, error, or the weather. */}
      {status === "loading" && (
        <View style={styles.result}>
          <ActivityIndicator
            color={AMBER}
            accessibilityLabel="Loading weather"
          />
        </View>
      )}
      {status === "error" && (
        <Text style={[styles.result, styles.error]} accessibilityRole="alert">
          {errorText}
        </Text>
      )}
      {status === "ready" && weather !== null && (
        <View
          style={styles.result}
          accessible
          accessibilityLabel={`${weather.city}: ${Math.round(weather.temp)} degrees, ${weather.description}`}
        >
          <Text style={styles.temp}>{Math.round(weather.temp)}°C</Text>
          <Text style={styles.description}>
            {capitalize(weather.description)} in {weather.city}
          </Text>
        </View>
      )}
    </View>
  );
}

// "overcast clouds" -> "Overcast clouds"
function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  title: {
    fontSize: 17,
    color: "#F5F5F5",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 16,
    color: "#F5F5F5",
    backgroundColor: "#121212",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AMBER,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "600",
    color: AMBER,
  },
  dimmed: {
    opacity: 0.5,
  },
  result: {
    marginTop: 12,
  },
  error: {
    fontSize: 15,
    color: RED,
  },
  temp: {
    fontSize: 32,
    fontWeight: "700",
    color: AMBER,
  },
  description: {
    marginTop: 2,
    fontSize: 15,
    color: "#A3A3A3",
  },
});
