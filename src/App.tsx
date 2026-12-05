import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type {
  DataScenario,
  EarlyWarningAlert,
  LiveWeatherRecord,
  MonitoredStation,
} from './types';
import {
  buildMonitoredStations,
  formatIstTimestamp,
  generateAutomatedAlerts,
} from './data/nerStations';
import { NerBrandEmblem } from './components/RiskVisuals';
import { DashboardView } from './components/DashboardView';
import { NerInteractiveMap } from './components/NerInteractiveMap';
import { AiPredictorView } from './components/AiPredictorView';
import { EarlyWarningView } from './components/EarlyWarningView';

type ActiveTab = 'dashboard' | 'map' | 'predictor' | 'alerts';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [scenario, setScenario] = useState<DataScenario>('live');
  const [liveWeatherMap, setLiveWeatherMap] = useState<Record<string, LiveWeatherRecord>>({});
  const [weatherFetchedAt, setWeatherFetchedAt] = useState<string | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [selectedStationId, setSelectedStationId] = useState<string>('sk-mangan');
  const [predictorTargetStation, setPredictorTargetStation] = useState<MonitoredStation | null>(null);
  const [acknowledgedAlertIds, setAcknowledgedAlertIds] = useState<Set<string>>(new Set());
  const [customAiAlerts, setCustomAiAlerts] = useState<EarlyWarningAlert[]>([]);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);

  // Listen for Tier 1 Google Maps Platform quota events
  useEffect(() => {
    const handleQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const fetchLiveWeather = useCallback(async (forceRefresh = false) => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const res = await fetch(`/api/weather/ner${forceRefresh ? '?refresh=true' : ''}`);
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.detail || payload.error || `HTTP ${res.status}`);
      }
      setLiveWeatherMap(payload.stations ?? {});
      setWeatherFetchedAt(payload.fetchedAt ?? new Date().toISOString());
    } catch (err) {
      setWeatherError(
        err instanceof Error ? err.message : 'Unable to fetch live weather feed.'
      );
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLiveWeather(false);
  }, [fetchLiveWeather]);

  const stations = useMemo(
    () => buildMonitoredStations(liveWeatherMap, scenario),
    [liveWeatherMap, scenario]
  );

  const alerts = useMemo(
    () => generateAutomatedAlerts(stations, scenario, acknowledgedAlertIds, customAiAlerts),
    [stations, scenario, acknowledgedAlertIds, customAiAlerts]
  );

  const unacknowledgedCount = useMemo(
    () => alerts.filter((a) => !a.acknowledged).length,
    [alerts]
  );

  const handleAnalyzeWithAi = (station: MonitoredStation) => {
    setSelectedStationId(station.id);
    setPredictorTargetStation(station);
    setActiveTab('predictor');
  };

  const handleToggleAcknowledge = (alertId: string) => {
    setAcknowledgedAlertIds((prev) => {
      const next = new Set(prev);
      if (next.has(alertId)) {
        next.delete(alertId);
      } else {
        next.add(alertId);
      }
      return next;
    });
    setCustomAiAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, acknowledged: !a.acknowledged } : a))
    );
  };

  const handleDispatchAiAlert = (alert: EarlyWarningAlert) => {
    setCustomAiAlerts((prev) => [alert, ...prev]);
  };

  const handleInspectFromAlert = (stationId: string) => {
    setSelectedStationId(stationId);
    setActiveTab('map');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-[#0B192C]">
      {/* Google Maps Platform Quota Notice (Non-blocking Sticky Top Banner) */}
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Clean 3-Zone Dark Blue Top Navigation Bar */}
      <header className="bg-[#0B192C] text-white border-b border-[#1A355B] sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Logo & Title */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <NerBrandEmblem className="w-8 h-8 shrink-0" />
            <span className="text-base font-bold tracking-tight text-white">
              NER Landslide EWS
            </span>
          </button>

          {/* Zone 2: 4 Clean Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-blue-100">
            {(
              [
                { id: 'dashboard', label: 'Live Dashboard' },
                { id: 'map', label: 'Geospatial Map' },
                { id: 'predictor', label: 'AI Predictor' },
                {
                  id: 'alerts',
                  label:
                    unacknowledgedCount > 0
                      ? `Early Warnings (${unacknowledgedCount})`
                      : 'Early Warnings',
                },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white border-[#60A5FA]'
                      : 'text-blue-200 border-transparent hover:text-white hover:border-blue-300/50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => void fetchLiveWeather(true)}
              disabled={weatherLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0B192C] bg-white hover:bg-blue-50 disabled:opacity-70 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
              <span>{weatherLoading ? 'Syncing…' : 'Sync Live Weather'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Strip */}
        <div className="md:hidden border-t border-[#1A355B] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
          {(
            [
              { id: 'dashboard', label: 'Dashboard' },
              { id: 'map', label: 'Map' },
              { id: 'predictor', label: 'AI Predictor' },
              { id: 'alerts', label: `Warnings (${unacknowledgedCount})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-2.5 py-1 rounded whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id ? 'bg-[#1D4ED8] text-white' : 'text-blue-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Official Project Title Header & Scenario / Provenance Control Bar */}
        <section className="bg-white border border-[#DCE4F0] rounded-lg px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-[#0B192C] tracking-tight">
              AI-Based Early Warning and Landslide Risk Monitoring System in North Eastern Region (NER), India
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
              <span>
                Meteorology:{' '}
                <strong className="font-medium text-[#0B192C]">
                  {scenario === 'live'
                    ? weatherError
                      ? 'Open-Meteo unavailable (fallback active)'
                      : `Open-Meteo Live Feed (${formatIstTimestamp(weatherFetchedAt)})`
                    : 'Simulated Stress Scenario'}
                </strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>
                Ground Displacement:{' '}
                <strong className="font-medium text-[#1D4ED8]">Simulated Demo Telemetry</strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>
                Risk Scores:{' '}
                <strong className="font-medium text-[#0B192C]">
                  Deterministic + AI Estimates (Uncalibrated)
                </strong>
              </span>
            </div>
          </div>

          {/* Interactive Scenario Mode Selector */}
          <div className="flex flex-col sm:items-end gap-1 shrink-0">
            <span className="text-[11px] font-medium text-slate-500">
              Monitoring & Drill Mode
            </span>
            <div
              role="group"
              aria-label="Monitoring scenario selector"
              className="inline-flex items-center bg-[#F4F7FB] border border-[#DCE4F0] rounded p-0.5"
            >
              {(
                [
                  { id: 'live', label: 'Live Weather' },
                  { id: 'monsoon_surge', label: 'Monsoon Surge (Sim)' },
                  { id: 'extreme_saturation', label: 'Cloudburst (Sim)' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setScenario(mode.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    scenario === mode.id
                      ? 'bg-[#0F2442] text-white'
                      : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Transparent Live Weather API Error Banner (if Open-Meteo fails) */}
        {weatherError && (
          <div className="bg-[#FFF7ED] border border-[#FDBA74] rounded-lg px-4 py-3 text-xs text-[#9A3412] flex flex-wrap items-center justify-between gap-2">
            <span>
              Live Open-Meteo meteorological sync failed ({weatherError}). Displaying baseline demonstration values clearly tagged as simulated until live feed reconnects.
            </span>
            <button
              type="button"
              onClick={() => void fetchLiveWeather(true)}
              className="font-semibold underline cursor-pointer whitespace-nowrap"
            >
              Retry Live Weather Sync
            </button>
          </div>
        )}

        {/* Active View Content */}
        {activeTab === 'dashboard' && (
          <DashboardView
            stations={stations}
            alerts={alerts}
            selectedStationId={selectedStationId}
            onSelectStation={setSelectedStationId}
            scenario={scenario}
            weatherLoading={weatherLoading}
            onOpenFullMap={() => setActiveTab('map')}
            onOpenAlerts={() => setActiveTab('alerts')}
            onAnalyzeWithAi={handleAnalyzeWithAi}
          />
        )}

        {activeTab === 'map' && (
          <NerInteractiveMap
            stations={stations}
            selectedStationId={selectedStationId}
            onSelectStation={setSelectedStationId}
            onAnalyzeWithAi={handleAnalyzeWithAi}
          />
        )}

        {activeTab === 'predictor' && (
          <AiPredictorView
            stations={stations}
            initialStation={predictorTargetStation}
            onDispatchAlert={handleDispatchAiAlert}
          />
        )}

        {activeTab === 'alerts' && (
          <EarlyWarningView
            alerts={alerts}
            onToggleAcknowledge={handleToggleAcknowledge}
            onInspectStation={handleInspectFromAlert}
          />
        )}
      </main>

      {/* Quiet Institutional Footer with Provenance & Operational Disclaimer */}
      <footer className="bg-white border-t border-[#DCE4F0] mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <div>
            Coverage: Arunachal Pradesh · Assam · Manipur · Meghalaya · Mizoram · Nagaland · Sikkim · Tripura
          </div>
          <div className="text-left sm:text-right">
            Decision-support prototype combining live Open-Meteo weather, simulated inclinometer telemetry, and AI geotechnical estimates. Follow official NDMA, SDMA, IMD, and GSI advisories for life-safety actions.
          </div>
        </div>
      </footer>
    </div>
  );
}
