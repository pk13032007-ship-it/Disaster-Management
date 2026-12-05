import { useMemo, useState } from 'react';
import { Check, Download, ShieldAlert } from 'lucide-react';
import type { EarlyWarningAlert, NerState, WarningColor } from '../types';
import { NER_STATES, formatIstTimestamp } from '../data/nerStations';
import { RiskStatusInline, WARNING_META } from './RiskVisuals';

interface EarlyWarningViewProps {
  alerts: EarlyWarningAlert[];
  onToggleAcknowledge: (alertId: string) => void;
  onInspectStation: (stationId: string) => void;
}

export function EarlyWarningView({
  alerts,
  onToggleAcknowledge,
  onInspectStation,
}: EarlyWarningViewProps) {
  const [levelFilter, setLevelFilter] = useState<WarningColor | 'ALL'>('ALL');
  const [stateFilter, setStateFilter] = useState<NerState | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'ACK'>('ALL');

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (levelFilter !== 'ALL' && a.warningColor !== levelFilter) return false;
      if (stateFilter !== 'ALL' && a.state !== stateFilter) return false;
      if (statusFilter === 'ACTIVE' && a.acknowledged) return false;
      if (statusFilter === 'ACK' && !a.acknowledged) return false;
      return true;
    });
  }, [alerts, levelFilter, stateFilter, statusFilter]);

  const counts = useMemo(() => {
    return {
      RED: alerts.filter((a) => a.warningColor === 'RED').length,
      ORANGE: alerts.filter((a) => a.warningColor === 'ORANGE').length,
      YELLOW: alerts.filter((a) => a.warningColor === 'YELLOW').length,
      ACTIVE: alerts.filter((a) => !a.acknowledged).length,
    };
  }, [alerts]);

  function handleExportCsv() {
    const header = [
      'Alert ID',
      'Warning Level',
      'Risk Level',
      'Risk Score',
      'Location',
      'District',
      'State',
      'Issued At (IST)',
      'Status',
      'Summary',
      'Primary Factors',
      'Recommendations',
    ];
    const rows = filteredAlerts.map((a) => [
      a.id,
      a.warningColor,
      a.riskLevel,
      String(a.riskScore),
      a.stationName,
      a.district,
      a.state,
      formatIstTimestamp(a.issuedAt),
      a.acknowledged ? 'Acknowledged' : 'Active',
      a.summary,
      a.contributingFactors.join(' | '),
      a.recommendations.join(' | '),
    ]);

    const csvContent = [header, ...rows]
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `NER-Landslide-Alerts-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* 4-Level Early Warning Protocol Matrix */}
      <section aria-label="Warning Level Definitions">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(['GREEN', 'YELLOW', 'ORANGE', 'RED'] as WarningColor[]).map((level) => {
            const meta = WARNING_META[level];
            const description =
              level === 'GREEN'
                ? 'Normal slope stability. Routine meteorological and drainage monitoring.'
                : level === 'YELLOW'
                ? 'Be alert. Watch hillside roads, clear culverts, and track 24h rain forecasts.'
                : level === 'ORANGE'
                ? 'High landslide risk. Mobilize DDMA teams and restrict night-time hill transit.'
                : 'Critical warning. Activate immediate evacuation for vulnerable toe-slope settlements.';
            const activeCount = level === 'GREEN' ? null : counts[level];

            return (
              <div
                key={level}
                className={`border rounded-lg p-4 ${meta.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold ${meta.textClass}`}>
                    {meta.symbol} {meta.protocolTitle}
                  </span>
                  {activeCount !== null && (
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#0B192C]">
                      {activeCount}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filter & Export Toolbar */}
      <div className="bg-white border border-[#DCE4F0] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center bg-[#F4F7FB] border border-[#DCE4F0] rounded p-0.5">
            {(['ALL', 'RED', 'ORANGE', 'YELLOW'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  levelFilter === lvl
                    ? 'bg-[#0F2442] text-white'
                    : 'text-slate-600 hover:text-[#0B192C]'
                }`}
              >
                {lvl === 'ALL' ? `All (${alerts.length})` : lvl}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter alerts by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value as NerState | 'ALL')}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded text-[#0B192C]"
          >
            <option value="ALL">All 8 NER States</option>
            {NER_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter alerts by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'ACK')}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded text-[#0B192C]"
          >
            <option value="ALL">Active & Acknowledged</option>
            <option value="ACTIVE">Active Unacknowledged ({counts.ACTIVE})</option>
            <option value="ACK">Acknowledged Only</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredAlerts.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0B192C] bg-[#F4F7FB] hover:bg-[#E5ECF6] border border-[#CBD5E1] disabled:opacity-50 rounded transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Alert Log (CSV)</span>
        </button>
      </div>

      {/* Alert Dispatch List */}
      {filteredAlerts.length === 0 ? (
        <div className="bg-white border border-[#DCE4F0] rounded-lg p-10 text-center">
          <ShieldAlert className="w-7 h-7 text-[#15803D] mx-auto mb-2.5" />
          <h3 className="text-base font-bold text-[#0B192C]">
            No Matching Early Warning Alerts
          </h3>
          <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
            Under current filter settings and meteorological conditions, no corridors exceed alert thresholds. Use the scenario switcher in the workspace bar to simulate Monsoon Surge or Extreme Saturation events, or dispatch an assessment from the AI Risk Predictor.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAlerts.map((alert) => {
            const meta = WARNING_META[alert.warningColor];
            return (
              <article
                key={alert.id}
                className={`bg-white border rounded-lg overflow-hidden transition-opacity ${
                  alert.acknowledged ? 'border-[#E2E8F0] opacity-80' : 'border-[#CBD5E1]'
                }`}
              >
                {/* Alert Top Header */}
                <div className="px-5 py-3.5 bg-[#F8FAFD] border-b border-[#E5ECF6] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <RiskStatusInline
                      warningColor={alert.warningColor}
                      riskLevel={alert.riskLevel}
                      score={alert.riskScore}
                    />
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-medium text-[#0B192C]">
                      {alert.district}, {alert.state}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500">{alert.sourceLabel}</span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-mono tabular-nums text-slate-600">
                      {formatIstTimestamp(alert.issuedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleAcknowledge(alert.id)}
                      className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        alert.acknowledged
                          ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                          : 'bg-white border-[#CBD5E1] text-[#0B192C] hover:bg-[#0F2442] hover:text-white hover:border-[#0F2442]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{alert.acknowledged ? 'Acknowledged' : 'Acknowledge'}</span>
                    </button>
                  </div>
                </div>

                {/* Alert Body */}
                <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-base font-bold text-[#0B192C]">{alert.stationName}</h3>
                      <button
                        type="button"
                        onClick={() => onInspectStation(alert.stationId)}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        Inspect on Map
                      </button>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{alert.summary}</p>

                    <div>
                      <div className="text-xs font-semibold text-[#0B192C] mb-1">
                        Contributing Risk Factors
                      </div>
                      <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                        {alert.contributingFactors.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="text-xs text-slate-600 pt-1">
                      <span className="font-semibold text-[#0B192C]">Affected Roads & Villages: </span>
                      {alert.affectedAssets.join(' · ')}
                    </div>
                  </div>

                  {/* Precautionary Action Box */}
                  <div className={`lg:col-span-5 border rounded-md p-4 ${meta.surfaceClass}`}>
                    <div className={`text-xs font-bold mb-2 ${meta.textClass}`}>
                      Precautionary Recommendations — {meta.shortDirective}
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-800 list-disc pl-4">
                      {alert.recommendations.map((rec, i) => (
                        <li key={i} className="leading-relaxed">
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
