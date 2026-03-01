/**
 * Weather route
 * GET /api/weather?lat=&lon=
 *
 * Proxies OpenWeatherMap so the API key stays server-side.
 * Falls back to a stubbed response in dev if OWM_API_KEY is missing.
 */
const express = require("express");
const axios = require("axios");
const router = express.Router();

const OWM_BASE = "https://api.openweathermap.org/data/2.5";

const CONDITION_EMOJI = {
  Clear: "☀️",
  Clouds: "☁️",
  Rain: "🌧️",
  Drizzle: "🌦️",
  Thunderstorm: "⛈️",
  Snow: "❄️",
  Mist: "🌫️",
  Fog: "🌫️",
  Haze: "🌫️",
};

router.get("/", async (req, res) => {
  const { lat, lon } = req.query;

  if (!lat || !lon) {
    return res.status(400).json({ error: "lat and lon required" });
  }

  // Dev stub when no API key
  const owmKey = process.env.OPENWEATHER_API_KEY ?? process.env.OWM_API_KEY;

  if (!owmKey) {
    return res.json(buildStub());
  }

  try {
    const { data } = await axios.get(`${OWM_BASE}/weather`, {
      params: {
        lat,
        lon,
        appid: owmKey,
        units: "imperial",
      },
      timeout: 8000,
    });

    return res.json(formatWeather(data));
  } catch (err) {
    console.error("OWM error:", err.message);
    // Return stub rather than erroring — planner still works offline
    return res.json(buildStub());
  }
});

// ── 5-day / 3-hour forecast ──────────────────────────────────

router.get("/forecast", async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: "lat and lon required" });

  const owmKey = process.env.OPENWEATHER_API_KEY ?? process.env.OWM_API_KEY;
  if (!owmKey) {
    return res.json({ forecast: [] });
  }

  try {
    const { data } = await axios.get(`${OWM_BASE}/forecast`, {
      params: {
        lat,
        lon,
        appid: owmKey,
        units: "imperial",
        cnt: 8, // 24 hours
      },
      timeout: 8000,
    });

    const forecast = data.list.map((item) => ({
      time: item.dt_txt,
      temp: Math.round(item.main.temp),
      condition: item.weather[0].main,
      description: item.weather[0].description,
      emoji: CONDITION_EMOJI[item.weather[0].main] ?? "🌤️",
    }));

    return res.json({ forecast });
  } catch {
    return res.json({ forecast: [] });
  }
});

// ── Helpers ──────────────────────────────────────────────────

function formatWeather(data) {
  const condition = data.weather[0].main;
  return {
    temp: Math.round(data.main.temp),
    feelsLike: Math.round(data.main.feels_like),
    tempMin: Math.round(data.main.temp_min),
    tempMax: Math.round(data.main.temp_max),
    humidity: data.main.humidity,
    condition,
    description: data.weather[0].description,
    emoji: CONDITION_EMOJI[condition] ?? "🌤️",
    icon: data.weather[0].icon,
    windSpeed: Math.round(data.wind?.speed ?? 0),
    cityName: data.name,
  };
}

function buildStub() {
  return {
    temp: 68,
    feelsLike: 65,
    tempMin: 60,
    tempMax: 74,
    humidity: 55,
    condition: "Clear",
    description: "clear sky",
    emoji: "☀️",
    icon: "01d",
    windSpeed: 8,
    cityName: "Your City",
    _stub: true,
  };
}

module.exports = router;
