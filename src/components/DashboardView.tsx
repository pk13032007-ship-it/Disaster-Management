import { useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { ArrowUpRight, AlertTriangle, Sparkles } from 'lucide-react';
import type { DataScenario, EarlyWarningAlert, MonitoredStation } from '../types';
import { NER_STATES, formatIstTimestamp } from '../data/nerStations';
import { NerInteractiveMap } from './NerInteractiveMap';
import { RiskStatusInline, WARNING_META } from './RiskVisuals';

interface DashboardViewProps {
  stations: MonitoredStation[];
  alerts: EarlyWarningAlert[];
  selectedStationId: string;
  onSelectStation: (stationId: string) => void;
  scenario: DataScenario;
  weatherLoading: boolean;
  onOpenFullMap: () => void;
  onOpenAlerts: () => void;
  onAnalyzeWithAi: (station: MonitoredStation) => void;
}

export function DashboardView({
  stations,
  alerts,
  selectedStationId,
  onSelectStation,
  scenario,
  weatherLoading,
  onOpenFullMap,
  onOpenAlerts,
  onAnalyzeWithAi,
}: DashboardViewProps) {
  const selectedStation = useMemo(
    () => stations.find((s) => s.id === selectedStationId) ?? stations[0],
    [stations, selectedStationId]
  );

  // Regional summary metrics
  const metrics = useMemo(() => {
    const highRiskCount = stations.filter(
      (s) => s.warningColor === 'ORANGE' || s.warningColor === 'RED'
    ).length;
    const criticalCount = stations.filter((s) => s.warningColor === 'RED').length;
    const moderateCount = stations.filter((s) => s.warningColor === 'YELLOW').length;

    const peakStation = [...stations].sort((a, b) => b.riskScore - a.riskScore)[0];
    const peakRainStation = [...stations].sort(
      (a, b) => b.rainfallIntensityMmHr - a.rainfallIntensityMmHr
    )[0];
    const peakCum7d = Math.max(...stations.map((s) => s.cumulative7dRainMm));
    const avgSoilMoisture = Math.round(
      stations.reduce((sum, s) => sum + s.soilMoisturePct, 0) / stations.length
    );
    const peakDisplacement = Math.max(...stations.map((s) => s.groundDisplacementMm));
    const avgTemp =
      stations.reduce((sum, s) => sum + s.temperatureC, 0) / stations.length;
    const avgHumidity = Math.round(
      stations.reduce((sum, s) => sum + s.humidityPct, 0) / stations.length
    );

    return {
      highRiskCount,
      criticalCount,
      moderateCount,
      peakStation,
      peakRainStation,
      peakCum7d,
      avgSoilMoisture,
      peakDisplacement,
      avgTemp,
      avgHumidity,
    };
  }, [stations]);

  // One summary row per NER state (highest risk corridor per state)
  const stateRows = useMemo(() => {
    return NER_STATES.map((stateName) => {
      const stateStations = stations.filter((s) => s.state === stateName);
      const top = [...stateStations].sort((a, b) => b.riskScore - a.riskScore)[0];
      const highCount = stateStations.filter(
        (s) => s.warningColor === 'ORANGE' || s.warningColor === 'RED'
      ).length;
      return {
        state: stateName,
        stationCount: stateStations.length,
        highCount,
        topStation: top,
      };
    }).sort((a, b) => b.topStation.riskScore - a.topStation.riskScore);
  }, [stations]);

  const activeAlerts = useMemo(
    () => alerts.filter((a) => !a.acknowledged),
    [alerts]
  );

  const weatherTag =
    scenario === 'live'
      ? weatherLoading
        ? 'Syncing Open-Meteo…'
        : 'Live Weather Feed'
      : 'Simulated Scenario';

  return (
    <div className="space-y-6">
      {/* 5-Column Telemetry KPI Strip */}
      <section aria-label="Regional Monitoring Telemetry">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* KPI 1: Regional Risk Status */}
          <div className="bg-white border border-[#DCE4F0] rounded-lg p-4 flex flex-col justify-between">
            <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
              <span className="font-medium text-[#0B192C]">NER Peak Risk Status</span>
              <span className="text-[11px]">Model Est.</span>
            </div>
            <div className="mt-2.5">
              <div className="text-base">
                <RiskStatusInline
                  warningColor={metrics.peakStation.warningColor}
                  riskLevel={metrics.peakStation.riskLevel}
                  score={metrics.peakStation.riskScore}
                />
              </div>
              <div className="text-xs text-slate-600 mt-1 truncate" title={metrics.peakStation.name}>
                Peak: {metrics.peakStation.district}, {metrics.peakStation.state}
              </div>
            </div>
          </div>

          {/* KPI 2: High-Risk Locations */}
          <div className="bg-white border border-[#DCE4F0] rounded-lg p-4 flex flex-col justify-between">
            <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
              <span className="font-medium text-[#0B192C]">High & Critical Sites</span>
              <span className="text-[11px]">16 Monitored</span>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-mono font-semibold tabular-nums text-[#0B192C]">
                  {metrics.highRiskCount}
                </span>
                <span className="text-xs font-mono text-slate-500">/ 16 corridors</span>
              </div>
              <div className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                {metrics.criticalCount} Critical · {metrics.moderateCount} Moderate
              </div>
            </div>
          </div>

          {/* KPI 3: Rainfall Monitoring */}
          <div className="bg-white border border-[#DCE4F0] rounded-lg p-4 flex flex-col justify-between">
            <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
              <span className="font-medium text-[#0B192C]">Rainfall Monitoring</span>
              <span className="text-[11px]">{weatherTag}</span>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-mono font-semibold tabular-nums text-[#0B192C]">
                  {metrics.peakRainStation.rainfallIntensityMmHr.toFixed(1)}
                </span>
                <span className="text-xs font-mono text-slate-500">mm/hr peak</span>
              </div>
              <div className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                7-Day max: {metrics.peakCum7d.toFixed(1)} mm
              </div>
            </div>
          </div>

          {/* KPI 4: Soil Moisture & Ground Movement */}
          <div className="bg-white border border-[#DCE4F0] rounded-lg p-4 flex flex-col justify-between">
            <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
              <span className="font-medium text-[#0B192C]">Soil & Ground Shift</span>
              <span className="text-[11px] text-[#1D4ED8]">Sim. Sensor</span>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-mono font-semibold tabular-nums text-[#0B192C]">
                  {metrics.avgSoilMoisture}%
                </span>
                <span className="text-xs font-mono text-slate-500">mean VWC</span>
              </div>
              <div className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                Peak shift: {metrics.peakDisplacement.toFixed(1)} mm (demo)
              </div>
            </div>
          </div>

          {/* KPI 5: Temperature & Humidity */}
          <div className="bg-white border border-[#DCE4F0] rounded-lg p-4 flex flex-col justify-between">
            <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
              <span className="font-medium text-[#0B192C]">Temp & Humidity</span>
              <span className="text-[11px]">{weatherTag}</span>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-mono font-semibold tabular-nums text-[#0B192C]">
                  {metrics.avgTemp.toFixed(1)}°C
                </span>
                <span className="text-xs font-mono text-slate-500">/ {metrics.avgHumidity}% RH</span>
              </div>
              <div className="text-xs text-slate-600 mt-1 truncate">
                {selectedStation.weatherDescription}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Operational Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column (7/12): Interactive NER Map + 8-State Matrix */}
        <div className="xl:col-span-7 space-y-6">
          <NerInteractiveMap
            stations={stations}
            selectedStationId={selectedStationId}
            onSelectStation={onSelectStation}
            onAnalyzeWithAi={onAnalyzeWithAi}
            compact
            onExpandFullMap={onOpenFullMap}
          />

          {/* All 8 Northeastern States Monitoring Matrix */}
          <div className="bg-white border border-[#DCE4F0] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E5ECF6] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0B192C]">
                  Eight Northeastern States — Corridor Risk Matrix
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any state corridor to inspect telemetry, rainfall trend, and exposed infrastructure.
                </p>
              </div>
              <span className="text-xs text-slate-500 font-mono">8 States · 16 Sites</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFD] border-b border-[#E5ECF6] text-slate-500 font-semibold">
                    <th className="py-2.5 px-4">State & Peak Corridor</th>
                    <th className="py-2.5 px-3 text-right">Rain (mm/hr)</th>
                    <th className="py-2.5 px-3 text-right">7d Rain</th>
                    <th className="py-2.5 px-3 text-right">Soil %</th>
                    <th className="py-2.5 px-3 text-right">Shift (Sim)</th>
                    <th className="py-2.5 px-4 text-right">Risk Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F8]">
                  {stateRows.map(({ state, topStation }) => {
                    const isSelected = topStation.id === selectedStationId;
                    return (
                      <tr
                        key={state}
                        onClick={() => onSelectStation(topStation.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFD]'
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-[#0B192C]">{state}</div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[230px]">
                            {topStation.name}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0B192C]">
                          {topStation.rainfallIntensityMmHr.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {topStation.cumulative7dRainMm.toFixed(0)} mm
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {topStation.soilMoisturePct}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {topStation.groundDisplacementMm.toFixed(1)} mm
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <RiskStatusInline
                            warningColor={topStation.warningColor}
                            riskLevel={topStation.riskLevel}
                            score={topStation.riskScore}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column (5/12): Active Alerts + Selected Station 48h Telemetry Chart */}
        <div className="xl:col-span-5 space-y-6">
          {/* Active Early Warnings Feed */}
          <div className="bg-white border border-[#DCE4F0] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E5ECF6] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#C2410C]" />
                <h2 className="text-sm font-bold text-[#0B192C]">
                  Active Early Warnings ({activeAlerts.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenAlerts}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
              >
                <span>Warning Console</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {activeAlerts.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm font-semibold text-[#15803D]">
                  ● GREEN — All 16 Monitored Corridors Normal
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  No corridors exceed YELLOW watch thresholds under current live conditions. Switch to a simulated monsoon scenario above to test automated RED/ORANGE escalation.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EDF2F8] max-h-[340px] overflow-y-auto">
                {activeAlerts.slice(0, 5).map((alert) => {
                  const meta = WARNING_META[alert.warningColor];
                  return (
                    <div
                      key={alert.id}
                      onClick={() => onSelectStation(alert.stationId)}
                      className="p-4 hover:bg-[#F8FAFD] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <RiskStatusInline
                          warningColor={alert.warningColor}
                          riskLevel={alert.riskLevel}
                          score={alert.riskScore}
                        />
                        <span className="text-[11px] font-mono tabular-nums text-slate-500">
                          {formatIstTimestamp(alert.issuedAt)}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[#0B192C] mt-1">
                        {alert.stationName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {alert.district}, {alert.state} · {meta.shortDirective}
                      </div>
                      <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                        {alert.contributingFactors[0]}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Corridor 48-Hour Rainfall & Soil Moisture Telemetry Chart */}
          <div className="bg-white border border-[#DCE4F0] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E5ECF6] flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-slate-500">
                  Selected Corridor Telemetry · {selectedStation.state}
                </div>
                <h2 className="text-sm font-bold text-[#0B192C] truncate mt-0.5">
                  {selectedStation.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onAnalyzeWithAi(selectedStation)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F2442] hover:bg-[#1D4ED8] rounded transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Predict</span>
              </button>
            </div>

            <div className="p-4">
              {/* Mini site specs */}
              <div className="grid grid-cols-3 gap-3 pb-3 mb-3 border-b border-[#EDF2F8] text-xs">
                <div>
                  <div className="text-[11px] text-slate-500">Slope / Elev</div>
                  <div className="font-mono tabular-nums font-semibold text-[#0B192C]">
                    {selectedStation.slopeAngleDeg}° / {selectedStation.elevationM}m
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">24h Forecast</div>
                  <div className="font-mono tabular-nums font-semibold text-[#0B192C]">
                    {selectedStation.forecast24hRainMm.toFixed(1)} mm
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Shift (Sim)</div>
                  <div className="font-mono tabular-nums font-semibold text-[#0B192C]">
                    {selectedStation.groundDisplacementMm.toFixed(1)} mm
                  </div>
                </div>
              </div>

              {/* 48h Composed Chart */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
                <span>48-Hour Rainfall (mm) & Surface Soil Moisture (%)</span>
                <span>{selectedStation.weatherSource}</span>
              </div>

              {selectedStation.hourlySeries.length > 0 ? (
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={selectedStation.hourlySeries}
                      margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5ECF6" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: '#64748B' }}
                        interval={3}
                      />
                      <YAxis
                        yAxisId="rain"
                        tick={{ fontSize: 10, fill: '#1D4ED8' }}
                        unit="mm"
                      />
                      <YAxis
                        yAxisId="soil"
                        orientation="right"
                        domain={[0, 100]}
                        tick={{ fontSize: 10, fill: '#0F2442' }}
                        unit="%"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0B192C',
                          border: '1px solid #1E3A5F',
                          borderRadius: '6px',
                          color: '#FFFFFF',
                          fontSize: '12px',
                        }}
                      />
                      <ReferenceLine
                        x="Now"
                        yAxisId="rain"
                        stroke="#64748B"
                        strokeDasharray="3 3"
                      />
                      <Bar
                        yAxisId="rain"
                        dataKey="rainMm"
                        name="Rainfall (mm/hr)"
                        fill="#2563EB"
                        radius={[2, 2, 0, 0]}
                        barSize={10}
                      />
                      <Line
                        yAxisId="soil"
                        type="monotone"
                        dataKey="soilMoisturePct"
                        name="Soil Moisture (%)"
                        stroke="#0F2442"
                        strokeWidth={2}
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[220px] flex items-center justify-center bg-[#F8FAFD] border border-[#E5ECF6] rounded text-xs text-slate-500">
                  {weatherLoading
                    ? 'Loading 48-hour live meteorological series from Open-Meteo…'
                    : 'Hourly series unavailable. Click "Sync Live Weather" in the header to retry.'}
                </div>
              )}

              {/* Exposed infrastructure summary */}
              <div className="mt-3 pt-3 border-t border-[#EDF2F8] text-xs space-y-1 text-slate-600">
                <div>
                  <span className="font-semibold text-[#0B192C]">Exposed Road/Rail:</span>{' '}
                  {selectedStation.affectedRoads.join('; ')}
                </div>
                <div>
                  <span className="font-semibold text-[#0B192C]">Nearby Settlements:</span>{' '}
                  {selectedStation.affectedVillages.join(', ')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
