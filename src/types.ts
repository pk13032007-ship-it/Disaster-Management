export type NerState =
  | 'Arunachal Pradesh'
  | 'Assam'
  | 'Manipur'
  | 'Meghalaya'
  | 'Mizoram'
  | 'Nagaland'
  | 'Sikkim'
  | 'Tripura';

export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Critical';
export type WarningColor = 'GREEN' | 'YELLOW' | 'ORANGE' | 'RED';

export type DataScenario = 'live' | 'monsoon_surge' | 'extreme_saturation';

export type DataProvenance =
  | 'Live Weather Analysis (Open-Meteo)'
  | 'Weather Forecast (24h Open-Meteo)'
  | 'Simulated Demo Telemetry'
  | 'Simulated Stress Scenario'
  | 'Deterministic Susceptibility Model'
  | 'AI-Generated Estimate (Gemini)';

export interface StationStaticProfile {
  id: string;
  name: string;
  corridor: string;
  district: string;
  state: NerState;
  lat: number;
  lng: number;
  elevationM: number;
  slopeAngleDeg: number;
  soilType: string;
  geologicalCondition: string;
  lithologyCode: string;
  affectedVillages: string[];
  affectedRoads: string[];
  criticalInfrastructure: string[];
  hazardRadiusM: number;
  /** Baseline demonstration inclinometer movement (mm) under dry/normal conditions */
  baseSimulatedDisplacementMm: number;
  /** Historical susceptibility weight (0-1) based on GSI NER landslide corridor profiles */
  geologicalSusceptibility: number;
}

export interface HourlyWeatherPoint {
  time: string;
  label: string;
  rainMm: number;
  soilMoisturePct: number;
  temperatureC: number;
  isForecast: boolean;
}

export interface LiveWeatherRecord {
  stationId: string;
  fetchedAt: string;
  temperatureC: number;
  humidityPct: number;
  rainfallIntensityMmHr: number;
  cumulative7dRainMm: number;
  forecast24hRainMm: number;
  surfaceSoilMoisturePct: number;
  windSpeedKmh: number;
  weatherCode: number;
  weatherDescription: string;
  hourlySeries: HourlyWeatherPoint[];
  source: 'Open-Meteo Live Weather API';
}

export interface RiskFactorContribution {
  factor: string;
  impact: 'High' | 'Medium' | 'Low';
  weightPercent: number;
  explanation: string;
}

export interface MonitoredStation extends StationStaticProfile {
  /** Live weather fields (or stress-adjusted when a simulation scenario is active) */
  temperatureC: number;
  humidityPct: number;
  rainfallIntensityMmHr: number;
  cumulative7dRainMm: number;
  forecast24hRainMm: number;
  soilMoisturePct: number;
  weatherDescription: string;
  weatherSource: DataProvenance;
  weatherFetchedAt: string | null;
  hourlySeries: HourlyWeatherPoint[];

  /** Explicitly tagged simulated geotechnical telemetry */
  groundDisplacementMm: number;
  displacementRateMmDay: number;
  sensorSource: 'Simulated Demo Telemetry' | 'Simulated Stress Scenario';

  /** Deterministic model output */
  riskScore: number;
  riskLevel: RiskLevel;
  warningColor: WarningColor;
  contributingFactors: RiskFactorContribution[];
  precautionaryRecommendations: string[];
}

export interface EarlyWarningAlert {
  id: string;
  stationId: string;
  stationName: string;
  district: string;
  state: NerState;
  warningColor: WarningColor;
  riskLevel: RiskLevel;
  riskScore: number;
  issuedAt: string;
  sourceLabel: string;
  summary: string;
  contributingFactors: string[];
  affectedAssets: string[];
  recommendations: string[];
  acknowledged: boolean;
}

export interface AiPredictionInput {
  locationName: string;
  state: NerState;
  rainfallIntensityMmHr: number;
  cumulative7dRainMm: number;
  soilMoisturePct: number;
  groundDisplacementMm: number;
  slopeAngleDeg: number;
  soilType: string;
  temperatureC: number;
  geologicalCondition: string;
  inputProvenanceNote: string;
}

export interface AiPredictionResult {
  riskScore: number;
  riskLevel: RiskLevel;
  warningColor: WarningColor;
  deterministicBaselineScore: number;
  summary: string;
  contributingFactors: RiskFactorContribution[];
  precautionaryRecommendations: string[];
  calibrationNotice: string;
  generatedAt: string;
  modelLabel: string;
  estimateProvenance: 'AI-Generated Estimate (Gemini)';
}
