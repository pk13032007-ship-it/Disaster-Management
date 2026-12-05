import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  NER_STATION_PROFILES,
  computeDeterministicRisk,
  classifyRisk,
} from './src/data/nerStations';
import type { AiPredictionInput, LiveWeatherRecord, HourlyWeatherPoint } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// WMO Weather Interpretation Codes
function describeWmoCode(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Hill fog / Mist';
  if (code <= 55) return 'Light drizzle';
  if (code <= 61) return 'Light rain';
  if (code <= 63) return 'Moderate rain';
  if (code <= 65) return 'Heavy rain';
  if (code <= 80) return 'Rain showers';
  if (code <= 82) return 'Heavy rain showers';
  if (code >= 95) return 'Thunderstorm & downpour';
  return 'Overcast / Mountain weather';
}

// 10-minute in-memory cache for Open-Meteo NER live weather batch
let cachedWeather: {
  fetchedAt: number;
  data: Record<string, LiveWeatherRecord>;
} | null = null;
const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000;

async function fetchLiveNerWeather(forceRefresh = false): Promise<Record<string, LiveWeatherRecord>> {
  const now = Date.now();
  if (!forceRefresh && cachedWeather && now - cachedWeather.fetchedAt < WEATHER_CACHE_TTL_MS) {
    return cachedWeather.data;
  }

  const lats = NER_STATION_PROFILES.map((s) => s.lat.toFixed(4)).join(',');
  const lngs = NER_STATION_PROFILES.map((s) => s.lng.toFixed(4)).join(',');

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}` +
    `&current=temperature_2m,relative_humidity_2m,rain,precipitation,weather_code,wind_speed_10m` +
    `&hourly=rain,soil_moisture_0_to_1cm,soil_moisture_3_to_9cm,temperature_2m` +
    `&daily=rain_sum` +
    `&past_days=7&forecast_days=2&timezone=Asia%2FKolkata`;

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    throw new Error(`Open-Meteo returned HTTP ${response.status}`);
  }

  const rawPayload = await response.json();
  const recordsArray = Array.isArray(rawPayload) ? rawPayload : [rawPayload];
  const fetchedAtIso = new Date().toISOString();
  const result: Record<string, LiveWeatherRecord> = {};

  NER_STATION_PROFILES.forEach((station, idx) => {
    const item = recordsArray[idx];
    if (!item || !item.current) return;

    const current = item.current;
    const hourlyTimes: string[] = item.hourly?.time ?? [];
    const hourlyRain: number[] = item.hourly?.rain ?? [];
    const hourlySm0: number[] = item.hourly?.soil_moisture_0_to_1cm ?? [];
    const hourlySm3: number[] = item.hourly?.soil_moisture_3_to_9cm ?? [];
    const hourlyTemp: number[] = item.hourly?.temperature_2m ?? [];

    // Identify index closest to current time
    const currentTimeStr: string = current.time ?? '';
    let currentIdx = hourlyTimes.findIndex((t) => t === currentTimeStr.slice(0, 13) + ':00');
    if (currentIdx < 0) {
      currentIdx = Math.max(0, hourlyTimes.length - 48);
    }

    // Surface soil moisture (Open-Meteo provides volumetric m³/m³, e.g. 0.32 -> 32%)
    const rawSm = hourlySm3[currentIdx] ?? hourlySm0[currentIdx] ?? 0.34;
    const surfaceSoilMoisturePct = Math.max(8, Math.min(90, Math.round(rawSm * 100)));

    // Past 7 days cumulative rainfall from daily.rain_sum (indices 0..6 are past 7 days)
    const dailyRain: number[] = item.daily?.rain_sum ?? [];
    const past7DaysRain = dailyRain.slice(0, 7).reduce((sum, val) => sum + (Number(val) || 0), 0);

    // Next 24h forecast rainfall from hourly.rain
    const next24Rain = hourlyRain
      .slice(currentIdx + 1, currentIdx + 25)
      .reduce((sum, val) => sum + (Number(val) || 0), 0);

    // Build 48-hour series (past 24h + next 24h sampled every 2 hours for clean chart readability)
    const startIdx = Math.max(0, currentIdx - 24);
    const endIdx = Math.min(hourlyTimes.length - 1, currentIdx + 24);
    const hourlySeries: HourlyWeatherPoint[] = [];

    for (let i = startIdx; i <= endIdx; i += 2) {
      const t = hourlyTimes[i] ?? '';
      const smVal = hourlySm3[i] ?? hourlySm0[i] ?? rawSm;
      const hourPart = t.slice(11, 16) || '';
      const dayPart = t.slice(8, 10) || '';
      hourlySeries.push({
        time: t,
        label: i === currentIdx ? 'Now' : `${dayPart}d ${hourPart}`,
        rainMm: Number((hourlyRain[i] ?? 0).toFixed(1)),
        soilMoisturePct: Math.max(8, Math.min(90, Math.round(smVal * 100))),
        temperatureC: Number((hourlyTemp[i] ?? current.temperature_2m ?? 20).toFixed(1)),
        isForecast: i > currentIdx,
      });
    }

    result[station.id] = {
      stationId: station.id,
      fetchedAt: fetchedAtIso,
      temperatureC: Number((current.temperature_2m ?? 20).toFixed(1)),
      humidityPct: Math.round(current.relative_humidity_2m ?? 75),
      rainfallIntensityMmHr: Number((current.rain ?? current.precipitation ?? 0).toFixed(1)),
      cumulative7dRainMm: Number(past7DaysRain.toFixed(1)),
      forecast24hRainMm: Number(next24Rain.toFixed(1)),
      surfaceSoilMoisturePct,
      windSpeedKmh: Number((current.wind_speed_10m ?? 0).toFixed(1)),
      weatherCode: Number(current.weather_code ?? 0),
      weatherDescription: describeWmoCode(Number(current.weather_code ?? 0)),
      hourlySeries,
      source: 'Open-Meteo Live Weather API',
    };
  });

  cachedWeather = { fetchedAt: now, data: result };
  return result;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // Live Open-Meteo meteorological feed for all 16 NER corridors
  app.get('/api/weather/ner', async (req, res) => {
    try {
      const force = req.query.refresh === 'true';
      const data = await fetchLiveNerWeather(force);
      res.json({
        source: 'Open-Meteo Live Weather API (ECMWF / GFS Regional Analysis)',
        fetchedAt: Object.values(data)[0]?.fetchedAt ?? new Date().toISOString(),
        stations: data,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch live meteorological feed';
      res.status(502).json({
        error: 'Live meteorological feed unavailable',
        detail: message,
      });
    }
  });

  // Server-side AI Landslide Risk Prediction powered by Gemini (gemini-4-hydrogen)
  app.post('/api/ai/predict', async (req, res) => {
    try {
      const input = req.body as Partial<AiPredictionInput>;

      // Validate required numeric and string parameters
      if (
        typeof input.rainfallIntensityMmHr !== 'number' ||
        typeof input.cumulative7dRainMm !== 'number' ||
        typeof input.soilMoisturePct !== 'number' ||
        typeof input.groundDisplacementMm !== 'number' ||
        typeof input.slopeAngleDeg !== 'number' ||
        typeof input.temperatureC !== 'number' ||
        !input.soilType ||
        !input.geologicalCondition
      ) {
        res.status(400).json({ error: 'Invalid or incomplete geotechnical input parameters.' });
        return;
      }

      const deterministic = computeDeterministicRisk({
        rainfallIntensityMmHr: input.rainfallIntensityMmHr,
        cumulative7dRainMm: input.cumulative7dRainMm,
        soilMoisturePct: input.soilMoisturePct,
        groundDisplacementMm: input.groundDisplacementMm,
        slopeAngleDeg: input.slopeAngleDeg,
        soilType: input.soilType,
        temperatureC: input.temperatureC,
        geologicalCondition: input.geologicalCondition,
      });

      const ai = getGeminiClient();

      const prompt = `You are a senior geotechnical engineer and landslide hazard specialist for the North Eastern Region (NER) of India (Geological Survey of India / NDMA domain standards).

Evaluate the following environmental and geotechnical monitoring inputs for landslide susceptibility and early warning classification:

- Location: ${input.locationName || 'Custom NER Slope Site'}, ${input.state || 'North Eastern Region, India'}
- Active Rainfall Intensity: ${input.rainfallIntensityMmHr} mm/hr
- Cumulative 7-Day Antecedent Rainfall: ${input.cumulative7dRainMm} mm
- Volumetric Soil Moisture: ${input.soilMoisturePct}%
- Ground Displacement (Inclinometer/Extensometer): ${input.groundDisplacementMm} mm
- Slope Angle: ${input.slopeAngleDeg} degrees
- Soil Type: ${input.soilType}
- Ambient Temperature: ${input.temperatureC} °C
- Geological Conditions: ${input.geologicalCondition}
- Input Data Provenance Note: ${input.inputProvenanceNote || 'User-submitted parameters'}
- Deterministic Geotechnical Susceptibility Reference Score: ${deterministic.riskScore}/100 (${deterministic.riskLevel})

Rules for your output:
1. Provide a calibrated-in-spirit but honest riskScore from 0 to 100 that reflects physical landslide mechanics (pore-water pressure from cumulative rainfall + intense rainfall trigger + soil saturation + active ground creep + slope angle + fragile NER geology). Keep within reasonable physical coherence with the deterministic reference score (${deterministic.riskScore}/100) unless strong interaction effects justify a shift.
2. Classify riskLevel strictly as "Low" (0-33), "Moderate" (34-55), "High" (56-77), or "Critical" (78-100).
3. Explain the top 4-5 contributing factors with percentage weights summing to 100, impact ("High", "Medium", "Low"), and concrete geotechnical reasoning citing the exact input values.
4. Provide 3-4 actionable, NER-appropriate precautionary recommendations for local communities and district disaster management authorities (DDMA/BRO/PWD).
5. In calibrationNotice, explicitly state that this is an AI-generated geotechnical risk estimate and NOT a statistically calibrated borehole-verified probability, so no fabricated confidence percentage is claimed.
6. Write clearly, concisely, and objectively without hype or sensationalism.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              riskScore: { type: Type.INTEGER, description: 'Estimated landslide risk score from 0 to 100.' },
              summary: { type: Type.STRING, description: 'Concise 2-3 sentence geotechnical hazard summary.' },
              contributingFactors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    factor: { type: Type.STRING },
                    impact: { type: Type.STRING, description: 'High, Medium, or Low' },
                    weightPercent: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['factor', 'impact', 'weightPercent', 'explanation'],
                },
              },
              precautionaryRecommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              calibrationNotice: {
                type: Type.STRING,
                description: 'Explicit scientific disclosure regarding uncalibrated AI estimate vs real borehole calibration.',
              },
            },
            required: [
              'riskScore',
              'summary',
              'contributingFactors',
              'precautionaryRecommendations',
              'calibrationNotice',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('AI model returned an empty assessment.');
      }

      const parsed = JSON.parse(rawText);
      const boundedScore = Math.max(0, Math.min(100, Math.round(Number(parsed.riskScore) || deterministic.riskScore)));
      const { riskLevel, warningColor } = classifyRisk(boundedScore);

      res.json({
        riskScore: boundedScore,
        riskLevel,
        warningColor,
        deterministicBaselineScore: deterministic.riskScore,
        summary: parsed.summary,
        contributingFactors: Array.isArray(parsed.contributingFactors)
          ? parsed.contributingFactors.map((f: Record<string, unknown>) => ({
              factor: String(f.factor ?? 'Environmental Factor'),
              impact:
                f.impact === 'High' || f.impact === 'Medium' || f.impact === 'Low' ? f.impact : 'Medium',
              weightPercent: Math.max(1, Math.min(100, Math.round(Number(f.weightPercent) || 20))),
              explanation: String(f.explanation ?? ''),
            }))
          : deterministic.contributingFactors,
        precautionaryRecommendations: Array.isArray(parsed.precautionaryRecommendations)
          ? parsed.precautionaryRecommendations.map(String)
          : deterministic.precautionaryRecommendations,
        calibrationNotice:
          parsed.calibrationNotice ||
          'AI-generated geotechnical risk estimate. Because no site-specific historical landslide inventory or calibrated borehole piezometer training set is attached, a statistical confidence percentage is intentionally withheld.',
        generatedAt: new Date().toISOString(),
        modelLabel: 'Gemini Geotechnical Reasoning + Deterministic Baseline',
        estimateProvenance: 'AI-Generated Estimate (Gemini)',
      });
    } catch (err) {
      console.error('AI prediction error:', err);
      const message = err instanceof Error ? err.message : 'AI risk prediction failed.';
      const status =
        message.includes('API_KEY') || message.includes('403')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({
        error: 'AI landslide assessment could not be completed.',
        detail: message,
      });
    }
  });

  // Mount Vite in dev or serve built assets in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NER Landslide Early Warning System listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
