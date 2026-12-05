import { useEffect, useState } from 'react';
import { AlertCircle, BellPlus, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import type {
  AiPredictionInput,
  AiPredictionResult,
  EarlyWarningAlert,
  MonitoredStation,
  NerState,
} from '../types';
import {
  GEOLOGICAL_CONDITIONS,
  NER_STATES,
  SOIL_TYPES,
  computeDeterministicRisk,
  formatIstTimestamp,
} from '../data/nerStations';
import { RiskStatusInline, WARNING_META } from './RiskVisuals';

interface AiPredictorViewProps {
  stations: MonitoredStation[];
  initialStation: MonitoredStation | null;
  onDispatchAlert: (alert: EarlyWarningAlert) => void;
}

export function AiPredictorView({
  stations,
  initialStation,
  onDispatchAlert,
}: AiPredictorViewProps) {
  const defaultStation = initialStation ?? stations[0];

  const [selectedSiteId, setSelectedSiteId] = useState<string>(defaultStation.id);
  const [locationName, setLocationName] = useState<string>(defaultStation.name);
  const [state, setState] = useState<NerState>(defaultStation.state);
  const [rainfallIntensityMmHr, setRainfallIntensityMmHr] = useState<number>(
    defaultStation.rainfallIntensityMmHr
  );
  const [cumulative7dRainMm, setCumulative7dRainMm] = useState<number>(
    defaultStation.cumulative7dRainMm
  );
  const [soilMoisturePct, setSoilMoisturePct] = useState<number>(
    defaultStation.soilMoisturePct
  );
  const [groundDisplacementMm, setGroundDisplacementMm] = useState<number>(
    defaultStation.groundDisplacementMm
  );
  const [slopeAngleDeg, setSlopeAngleDeg] = useState<number>(defaultStation.slopeAngleDeg);
  const [soilType, setSoilType] = useState<string>(defaultStation.soilType);
  const [temperatureC, setTemperatureC] = useState<number>(defaultStation.temperatureC);
  const [geologicalCondition, setGeologicalCondition] = useState<string>(
    defaultStation.geologicalCondition
  );
  const [inputProvenanceNote, setInputProvenanceNote] = useState<string>(
    `${defaultStation.weatherSource} + ${defaultStation.sensorSource}`
  );

  const [isPredicting, setIsPredicting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiPredictionResult | null>(null);
  const [alertDispatched, setAlertDispatched] = useState(false);

  // Sync form when user clicks "Run AI Assessment" from Map or Dashboard
  useEffect(() => {
    if (!initialStation) return;
    applyStation(initialStation);
  }, [initialStation]);

  function applyStation(st: MonitoredStation) {
    setSelectedSiteId(st.id);
    setLocationName(st.name);
    setState(st.state);
    setRainfallIntensityMmHr(st.rainfallIntensityMmHr);
    setCumulative7dRainMm(st.cumulative7dRainMm);
    setSoilMoisturePct(st.soilMoisturePct);
    setGroundDisplacementMm(st.groundDisplacementMm);
    setSlopeAngleDeg(st.slopeAngleDeg);
    setSoilType(st.soilType);
    setTemperatureC(st.temperatureC);
    setGeologicalCondition(st.geologicalCondition);
    setInputProvenanceNote(`${st.weatherSource} + ${st.sensorSource}`);
    setResult(null);
    setError(null);
    setAlertDispatched(false);
  }

  function applyManualEdit() {
    setInputProvenanceNote('Manual User Scenario Parameters (Simulated What-If Input)');
    setAlertDispatched(false);
  }

  // Instant deterministic preview before/alongside AI run
  const deterministicPreview = computeDeterministicRisk({
    rainfallIntensityMmHr,
    cumulative7dRainMm,
    soilMoisturePct,
    groundDisplacementMm,
    slopeAngleDeg,
    soilType,
    temperatureC,
    geologicalCondition,
  });

  async function handleRunAiPrediction(e: React.FormEvent) {
    e.preventDefault();
    setIsPredicting(true);
    setError(null);
    setAlertDispatched(false);

    const payload: AiPredictionInput = {
      locationName,
      state,
      rainfallIntensityMmHr,
      cumulative7dRainMm,
      soilMoisturePct,
      groundDisplacementMm,
      slopeAngleDeg,
      soilType,
      temperatureC,
      geologicalCondition,
      inputProvenanceNote,
    };

    try {
      const response = await fetch('/api/ai/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || data.error || `Server error (${response.status})`);
      }

      setResult(data as AiPredictionResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI prediction service.');
    } finally {
      setIsPredicting(false);
    }
  }

  function handleDispatchAiAlert() {
    if (!result) return;
    const matchedSite = stations.find((s) => s.id === selectedSiteId);
    const newAlert: EarlyWarningAlert = {
      id: `ai-alert-${Date.now()}`,
      stationId: selectedSiteId,
      stationName: locationName,
      district: matchedSite?.district ?? 'Custom Assessment',
      state,
      warningColor: result.warningColor,
      riskLevel: result.riskLevel,
      riskScore: result.riskScore,
      issuedAt: result.generatedAt,
      sourceLabel: 'AI-Generated Assessment Dispatch (Gemini)',
      summary: result.summary,
      contributingFactors: result.contributingFactors.map(
        (f) => `${f.factor} (${f.weightPercent}%): ${f.explanation}`
      ),
      affectedAssets: matchedSite
        ? [...matchedSite.affectedRoads, ...matchedSite.affectedVillages.slice(0, 2)]
        : [`${locationName}, ${state}`],
      recommendations: result.precautionaryRecommendations,
      acknowledged: false,
    };
    onDispatchAlert(newAlert);
    setAlertDispatched(true);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Panel (5/12): 8-Parameter Environmental & Geotechnical Inputs */}
      <form
        onSubmit={handleRunAiPrediction}
        className="lg:col-span-5 bg-white border border-[#DCE4F0] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-4 bg-[#0B192C] text-white">
          <h2 className="text-sm font-bold tracking-tight">
            AI Landslide Risk Predictor — Environmental Inputs
          </h2>
          <p className="text-xs text-blue-200 mt-1">
            Load a monitored NER corridor or test custom hydro-geotechnical conditions.
          </p>
        </div>

        <div className="p-5 space-y-4">
          {/* Corridor Quick-Loader */}
          <div>
            <label htmlFor="site-loader" className="block text-xs font-semibold text-[#0B192C] mb-1.5">
              Load Monitored NER Corridor
            </label>
            <select
              id="site-loader"
              value={selectedSiteId}
              onChange={(e) => {
                const found = stations.find((s) => s.id === e.target.value);
                if (found) applyStation(found);
              }}
              className="w-full px-3 py-2 text-xs bg-[#F8FAFD] border border-[#CBD5E1] rounded text-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            >
              {stations.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.state} — {st.name} (Baseline: {st.riskScore}/100)
                </option>
              ))}
            </select>
            <div className="text-[11px] text-slate-500 mt-1">
              Input Provenance: <span className="font-medium text-slate-700">{inputProvenanceNote}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#EDF2F8]">
            <div>
              <label htmlFor="state-select" className="block text-xs font-medium text-slate-700 mb-1">
                State (NER)
              </label>
              <select
                id="state-select"
                value={state}
                onChange={(e) => {
                  setState(e.target.value as NerState);
                  applyManualEdit();
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded bg-white"
              >
                {NER_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="location-input" className="block text-xs font-medium text-slate-700 mb-1">
                Site / Corridor Name
              </label>
              <input
                id="location-input"
                type="text"
                value={locationName}
                onChange={(e) => {
                  setLocationName(e.target.value);
                  applyManualEdit();
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded bg-white"
              />
            </div>
          </div>

          {/* 1. Rainfall Intensity */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="rain-intensity" className="font-medium text-[#0B192C]">
                1. Rainfall Intensity
              </label>
              <span className="font-mono tabular-nums font-semibold text-[#1D4ED8]">
                {rainfallIntensityMmHr.toFixed(1)} mm/hr
              </span>
            </div>
            <input
              id="rain-intensity"
              type="range"
              min={0}
              max={60}
              step={0.5}
              value={rainfallIntensityMmHr}
              onChange={(e) => {
                setRainfallIntensityMmHr(Number(e.target.value));
                applyManualEdit();
              }}
              className="w-full accent-[#1D4ED8]"
            />
          </div>

          {/* 2. Cumulative 7-Day Rainfall */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="cum-rain" className="font-medium text-[#0B192C]">
                2. Cumulative Rainfall (Past 7 Days)
              </label>
              <span className="font-mono tabular-nums font-semibold text-[#1D4ED8]">
                {cumulative7dRainMm.toFixed(0)} mm
              </span>
            </div>
            <input
              id="cum-rain"
              type="range"
              min={0}
              max={450}
              step={5}
              value={cumulative7dRainMm}
              onChange={(e) => {
                setCumulative7dRainMm(Number(e.target.value));
                applyManualEdit();
              }}
              className="w-full accent-[#1D4ED8]"
            />
          </div>

          {/* 3. Soil Moisture */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="soil-moisture" className="font-medium text-[#0B192C]">
                3. Volumetric Soil Moisture
              </label>
              <span className="font-mono tabular-nums font-semibold text-[#1D4ED8]">
                {soilMoisturePct}%
              </span>
            </div>
            <input
              id="soil-moisture"
              type="range"
              min={10}
              max={90}
              step={1}
              value={soilMoisturePct}
              onChange={(e) => {
                setSoilMoisturePct(Number(e.target.value));
                applyManualEdit();
              }}
              className="w-full accent-[#1D4ED8]"
            />
          </div>

          {/* 4. Ground Displacement */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="displacement" className="font-medium text-[#0B192C]">
                4. Ground Displacement (Inclinometer / Demo)
              </label>
              <span className="font-mono tabular-nums font-semibold text-[#1D4ED8]">
                {groundDisplacementMm.toFixed(1)} mm
              </span>
            </div>
            <input
              id="displacement"
              type="range"
              min={0}
              max={30}
              step={0.5}
              value={groundDisplacementMm}
              onChange={(e) => {
                setGroundDisplacementMm(Number(e.target.value));
                applyManualEdit();
              }}
              className="w-full accent-[#1D4ED8]"
            />
          </div>

          {/* 5. Slope Angle & 7. Temperature */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="slope-angle" className="font-medium text-[#0B192C]">
                  5. Slope Angle
                </label>
                <span className="font-mono tabular-nums font-semibold text-[#1D4ED8]">
                  {slopeAngleDeg}°
                </span>
              </div>
              <input
                id="slope-angle"
                type="range"
                min={10}
                max={65}
                step={1}
                value={slopeAngleDeg}
                onChange={(e) => {
                  setSlopeAngleDeg(Number(e.target.value));
                  applyManualEdit();
                }}
                className="w-full accent-[#1D4ED8]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="temp-c" className="font-medium text-[#0B192C]">
                  7. Temperature
                </label>
                <span className="font-mono tabular-nums font-semibold text-[#1D4ED8]">
                  {temperatureC.toFixed(1)}°C
                </span>
              </div>
              <input
                id="temp-c"
                type="range"
                min={-2}
                max={40}
                step={0.5}
                value={temperatureC}
                onChange={(e) => {
                  setTemperatureC(Number(e.target.value));
                  applyManualEdit();
                }}
                className="w-full accent-[#1D4ED8]"
              />
            </div>
          </div>

          {/* 6. Soil Type */}
          <div>
            <label htmlFor="soil-type" className="block text-xs font-medium text-[#0B192C] mb-1">
              6. Soil Type
            </label>
            <select
              id="soil-type"
              value={soilType}
              onChange={(e) => {
                setSoilType(e.target.value);
                applyManualEdit();
              }}
              className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded bg-white"
            >
              {SOIL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* 8. Geological Conditions */}
          <div>
            <label htmlFor="geo-cond" className="block text-xs font-medium text-[#0B192C] mb-1">
              8. Geological Conditions
            </label>
            <select
              id="geo-cond"
              value={geologicalCondition}
              onChange={(e) => {
                setGeologicalCondition(e.target.value);
                applyManualEdit();
              }}
              className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded bg-white"
            >
              {GEOLOGICAL_CONDITIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Deterministic Preview Row */}
          <div className="p-3 bg-[#F4F7FB] border border-[#DCE4F0] rounded flex items-center justify-between text-xs">
            <span className="text-slate-600">Deterministic Baseline Score:</span>
            <RiskStatusInline
              warningColor={deterministicPreview.warningColor}
              riskLevel={deterministicPreview.riskLevel}
              score={deterministicPreview.riskScore}
            />
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={isPredicting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded transition-colors cursor-pointer"
          >
            {isPredicting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Running AI Geotechnical Analysis…</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Analyze Risk with AI Model</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Right Panel (7/12): AI Prediction Result, Factor Attribution & Precautions */}
      <div className="lg:col-span-7 space-y-5">
        {error && (
          <div className="bg-[#FEF2F2] border border-[#FCA5A5] rounded-lg p-4 flex items-start gap-3 text-xs text-[#991B1B]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">AI Prediction Request Failed</div>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {!result && !isPredicting && (
          <div className="bg-white border border-[#DCE4F0] rounded-lg p-6">
            <div className="text-xs text-slate-500">
              Deterministic Reference Preview · {locationName}, {state}
            </div>
            <h3 className="text-lg font-bold text-[#0B192C] mt-1">
              Ready for AI-Based Geotechnical Risk Synthesis
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-2xl">
              Adjust any of the eight environmental parameters on the left and click{' '}
              <span className="font-semibold text-[#0B192C]">Analyze Risk with AI Model</span> to generate a full susceptibility score (0–100), multi-factor physical explanation, and NER-specific precautionary guidance.
            </p>

            {/* Show transparent deterministic factor breakdown while awaiting AI call */}
            <div className="mt-5 pt-5 border-t border-[#EDF2F8]">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-semibold text-[#0B192C]">
                  Current Deterministic Model Factor Breakdown
                </span>
                <RiskStatusInline
                  warningColor={deterministicPreview.warningColor}
                  riskLevel={deterministicPreview.riskLevel}
                  score={deterministicPreview.riskScore}
                />
              </div>
              <div className="space-y-3">
                {deterministicPreview.contributingFactors.map((f) => (
                  <div key={f.factor}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-[#0B192C]">{f.factor}</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {f.weightPercent}% · {f.impact} Impact
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#EDF2F8] rounded overflow-hidden">
                      <div
                        className="h-full bg-[#0F2442]"
                        style={{ width: `${Math.min(100, f.weightPercent * 2.2)}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{f.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {isPredicting && (
          <div className="bg-white border border-[#DCE4F0] rounded-lg p-8 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#1D4ED8] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#0B192C]">
              Evaluating 8 Geotechnical & Meteorological Parameters…
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Synthesizing rainfall intensity, 7-day antecedent saturation, inclinometer displacement, slope gradient, and NER lithology.
            </p>
          </div>
        )}

        {result && !isPredicting && (
          <div className="bg-white border border-[#DCE4F0] rounded-lg overflow-hidden">
            {/* Result Header */}
            <div className="p-5 border-b border-[#E5ECF6] bg-[#F8FAFD] flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500">
                  {result.estimateProvenance} · {formatIstTimestamp(result.generatedAt)}
                </div>
                <h3 className="text-lg font-bold text-[#0B192C] mt-1">
                  {locationName}, {state}
                </h3>
                <div className="mt-1.5">
                  <RiskStatusInline
                    warningColor={result.warningColor}
                    riskLevel={result.riskLevel}
                  />
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs text-slate-500">Estimated Risk Score</div>
                <div className="text-4xl font-mono font-bold tabular-nums text-[#0B192C] leading-none mt-1">
                  {result.riskScore}
                  <span className="text-base font-normal text-slate-400">/100</span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-1">
                  Deterministic ref: {result.deterministicBaselineScore}/100
                </div>
              </div>
            </div>

            {/* Linear Risk Scale Bar */}
            <div className="px-5 pt-4">
              <div className="h-2.5 w-full bg-[#EDF2F8] rounded overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${WARNING_META[result.warningColor].barClass}`}
                  style={{ width: `${result.riskScore}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>0 · Low (GREEN)</span>
                <span>34 · Moderate (YELLOW)</span>
                <span>56 · High (ORANGE)</span>
                <span>78–100 · Critical (RED)</span>
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* Executive Geotechnical Summary */}
              <div>
                <h4 className="text-xs font-bold text-[#0B192C] mb-1.5">
                  Geotechnical Assessment Summary
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed">{result.summary}</p>
              </div>

              {/* Calibration & Confidence Transparency */}
              <div className="p-3.5 bg-[#F4F7FB] border border-[#DCE4F0] rounded text-xs text-slate-700">
                <div className="font-semibold text-[#0B192C] mb-1">
                  Model Calibration & Confidence Disclosure
                </div>
                <p className="leading-relaxed">{result.calibrationNotice}</p>
              </div>

              {/* Major Contributing Factors */}
              <div>
                <h4 className="text-xs font-bold text-[#0B192C] mb-3">
                  Major Contributing Factors
                </h4>
                <div className="space-y-3">
                  {result.contributingFactors.map((factor, idx) => (
                    <div key={`${factor.factor}-${idx}`} className="pb-3 border-b border-[#EDF2F8] last:border-b-0 last:pb-0">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#0B192C]">{factor.factor}</span>
                        <span className="font-mono tabular-nums text-slate-600">
                          {factor.weightPercent}% weight · {factor.impact} Impact
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#EDF2F8] rounded overflow-hidden">
                        <div
                          className="h-full bg-[#1D4ED8]"
                          style={{ width: `${Math.min(100, factor.weightPercent)}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {factor.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Precautionary Recommendations */}
              <div className="pt-2 border-t border-[#E5ECF6]">
                <h4 className="text-xs font-bold text-[#0B192C] mb-2">
                  Precautionary Recommendations (Authorities & Local Communities)
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                  {result.precautionaryRecommendations.map((rec, i) => (
                    <li key={i} className="leading-relaxed">
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Dispatch to Early Warning System */}
              <div className="pt-3 border-t border-[#E5ECF6] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  {result.warningColor === 'GREEN'
                    ? 'Risk is currently Low (GREEN); formal warning dispatch is optional.'
                    : `Elevated ${result.warningColor} risk detected. Log this assessment in the Early Warning Center.`}
                </span>

                {alertDispatched ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Logged in Early Warning Feed</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleDispatchAiAlert}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2442] hover:bg-[#1D4ED8] rounded transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <BellPlus className="w-3.5 h-3.5" />
                    <span>Issue Early Warning Alert</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
