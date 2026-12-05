import { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useMap,
  useMapsLibrary,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import { Crosshair, Layers, MapPin, Mountain, Sparkles } from 'lucide-react';
import type { MonitoredStation, NerState, WarningColor } from '../types';
import { NER_STATES } from '../data/nerStations';
import { WARNING_META, RiskStatusInline } from './RiskVisuals';

const NER_CENTER = { lat: 25.55, lng: 92.15 };
const NER_DEFAULT_ZOOM = 7;

const STATE_VIEWPORTS: Record<NerState, { center: { lat: number; lng: number }; zoom: number }> = {
  'Arunachal Pradesh': { center: { lat: 27.3, lng: 93.2 }, zoom: 8 },
  Assam: { center: { lat: 25.75, lng: 92.6 }, zoom: 8 },
  Manipur: { center: { lat: 25.1, lng: 93.88 }, zoom: 9 },
  Meghalaya: { center: { lat: 25.32, lng: 91.95 }, zoom: 9 },
  Mizoram: { center: { lat: 23.3, lng: 92.75 }, zoom: 8 },
  Nagaland: { center: { lat: 26.05, lng: 94.25 }, zoom: 9 },
  Sikkim: { center: { lat: 27.38, lng: 88.53 }, zoom: 10 },
  Tripura: { center: { lat: 23.88, lng: 91.92 }, zoom: 9 },
};

interface StationMarkerProps {
  station: MonitoredStation;
  isSelected: boolean;
  onSelect: (station: MonitoredStation) => void;
  onAnalyzeWithAi?: (station: MonitoredStation) => void;
  showInfoWindow: boolean;
  onCloseInfoWindow: () => void;
}

function StationMarker({
  station,
  isSelected,
  onSelect,
  onAnalyzeWithAi,
  showInfoWindow,
  onCloseInfoWindow,
}: StationMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const meta = WARNING_META[station.warningColor];

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: station.lat, lng: station.lng }}
        title={`${station.name} — ${station.riskLevel} Risk (${station.riskScore}/100)`}
        zIndex={isSelected ? 100 : station.riskScore}
        onClick={() => onSelect(station)}
      >
        <div
          className="relative flex flex-col items-center cursor-pointer select-none transition-transform duration-150 hover:scale-110"
          style={{ transform: isSelected ? 'scale(1.16)' : undefined }}
        >
          <div
            className="flex items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums text-white shadow-md"
            style={{
              width: isSelected ? 34 : 28,
              height: isSelected ? 34 : 28,
              backgroundColor: meta.hex,
              border: isSelected ? '3px solid #0B192C' : '2px solid #FFFFFF',
              boxShadow: isSelected
                ? '0 0 0 3px rgba(29, 78, 216, 0.35), 0 4px 10px rgba(11, 25, 44, 0.35)'
                : '0 2px 6px rgba(11, 25, 44, 0.3)',
            }}
          >
            {station.riskScore}
          </div>
          {isSelected && (
            <div className="mt-1 px-2 py-0.5 bg-[#0B192C] text-white text-[11px] font-medium rounded shadow-sm whitespace-nowrap max-w-[180px] truncate">
              {station.district} · {station.state}
            </div>
          )}
        </div>
      </AdvancedMarker>

      {showInfoWindow && marker && (
        <InfoWindow anchor={marker} onCloseClick={onCloseInfoWindow} maxWidth={300}>
          <div className="p-1 text-[#0B192C] font-sans">
            <div className="text-xs text-slate-500 mb-0.5">
              {station.state} · {station.district}
            </div>
            <div className="text-sm font-semibold text-[#0B192C] leading-snug mb-1.5">
              {station.name}
            </div>
            <div className="text-xs mb-2">
              <RiskStatusInline
                warningColor={station.warningColor}
                riskLevel={station.riskLevel}
                score={station.riskScore}
              />
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 py-2 border-y border-slate-200 text-xs">
              <div>
                <div className="text-[11px] text-slate-500">Rainfall Rate</div>
                <div className="font-mono tabular-nums font-semibold">
                  {station.rainfallIntensityMmHr.toFixed(1)} mm/hr
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">7-Day Rain</div>
                <div className="font-mono tabular-nums font-semibold">
                  {station.cumulative7dRainMm.toFixed(1)} mm
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Soil Moisture</div>
                <div className="font-mono tabular-nums font-semibold">{station.soilMoisturePct}%</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Slope Angle</div>
                <div className="font-mono tabular-nums font-semibold">{station.slopeAngleDeg}°</div>
              </div>
            </div>

            <div className="mt-2 text-[11px] text-slate-600 space-y-1">
              <div>
                <span className="font-semibold text-[#0B192C]">Corridor:</span> {station.affectedRoads[0]}
              </div>
              <div>
                <span className="font-semibold text-[#0B192C]">Nearby Villages:</span>{' '}
                {station.affectedVillages.slice(0, 3).join(', ')}
              </div>
            </div>

            {onAnalyzeWithAi && (
              <button
                type="button"
                onClick={() => onAnalyzeWithAi(station)}
                className="mt-2.5 w-full px-3 py-1.5 text-xs font-semibold text-white bg-[#0F2442] hover:bg-[#1D4ED8] rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Analyze Site with AI Model
              </button>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

/**
 * Imperative hazard-zone radius circles & programmatic camera focusing stored in useRef.
 */
function MapOverlaysAndCamera({
  stations,
  selectedState,
  selectedStationId,
  showHazardZones,
  resetSignal,
}: {
  stations: MonitoredStation[];
  selectedState: NerState | 'ALL';
  selectedStationId: string;
  showHazardZones: boolean;
  resetSignal: number;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const circlesRef = useRef<Array<{ setMap: (target: null) => void }>>([]);

  // Pan/zoom when state filter changes
  useEffect(() => {
    if (!map) return;
    if (selectedState === 'ALL') {
      map.panTo(NER_CENTER);
      map.setZoom(NER_DEFAULT_ZOOM);
    } else {
      const vp = STATE_VIEWPORTS[selectedState];
      map.panTo(vp.center);
      map.setZoom(vp.zoom);
    }
  }, [map, selectedState, resetSignal]);

  // Subtle pan when user clicks a station from external table/list
  const prevStationRef = useRef<string | null>(null);
  useEffect(() => {
    if (!map || !selectedStationId) return;
    if (prevStationRef.current === selectedStationId) return;
    prevStationRef.current = selectedStationId;
    const st = stations.find((s) => s.id === selectedStationId);
    if (st) {
      map.panTo({ lat: st.lat, lng: st.lng });
    }
  }, [map, selectedStationId, stations]);

  // Render translucent hazard corridor circles cleanly via useRef (no state mutation loops)
  useEffect(() => {
    circlesRef.current.forEach((c) => c.setMap(null));
    circlesRef.current = [];

    if (!map || !showHazardZones || !mapsLib?.Circle) {
      return;
    }

    const created = stations.map((st) => {
      const color = WARNING_META[st.warningColor].hex;
      return new mapsLib.Circle({
        map,
        center: { lat: st.lat, lng: st.lng },
        radius: st.hazardRadiusM,
        fillColor: color,
        fillOpacity: st.warningColor === 'RED' ? 0.22 : st.warningColor === 'ORANGE' ? 0.17 : 0.12,
        strokeColor: color,
        strokeOpacity: 0.55,
        strokeWeight: 1,
        clickable: false,
      });
    });

    circlesRef.current = created;

    return () => {
      created.forEach((c) => c.setMap(null));
      circlesRef.current = [];
    };
  }, [map, mapsLib, stations, showHazardZones]);

  return null;
}

function MapLoadingNotice() {
  const status = useApiLoadingStatus();
  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0B192C]/90 text-white p-6 text-center">
        <Mountain className="w-8 h-8 text-blue-300 mb-3" />
        <p className="text-sm font-semibold">Google Maps Platform failed to initialize.</p>
        <p className="text-xs text-slate-300 mt-1 max-w-md">
          Verify your Google Maps API key configuration or check browser console details. All station tables and AI prediction tools remain operational.
        </p>
      </div>
    );
  }
  return null;
}

interface NerInteractiveMapProps {
  stations: MonitoredStation[];
  selectedStationId: string;
  onSelectStation: (stationId: string) => void;
  onAnalyzeWithAi?: (station: MonitoredStation) => void;
  compact?: boolean;
  onExpandFullMap?: () => void;
}

export function NerInteractiveMap({
  stations,
  selectedStationId,
  onSelectStation,
  onAnalyzeWithAi,
  compact = false,
  onExpandFullMap,
}: NerInteractiveMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [selectedState, setSelectedState] = useState<NerState | 'ALL'>('ALL');
  const [riskFilter, setRiskFilter] = useState<WarningColor | 'ALL'>('ALL');
  const [mapTypeId, setMapTypeId] = useState<'terrain' | 'hybrid' | 'roadmap'>('terrain');
  const [showHazardZones, setShowHazardZones] = useState(true);
  const [openInfoWindowId, setOpenInfoWindowId] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);

  const filteredStations = useMemo(() => {
    return stations.filter((s) => {
      if (selectedState !== 'ALL' && s.state !== selectedState) return false;
      if (riskFilter !== 'ALL' && s.warningColor !== riskFilter) return false;
      return true;
    });
  }, [stations, selectedState, riskFilter]);

  const selectedStation = useMemo(
    () => stations.find((s) => s.id === selectedStationId) ?? stations[0],
    [stations, selectedStationId]
  );

  const handleSelectMarker = (station: MonitoredStation) => {
    onSelectStation(station.id);
    setOpenInfoWindowId(station.id);
  };

  return (
    <div className="bg-white border border-[#DCE4F0] rounded-lg overflow-hidden">
      {/* Map Controls Header */}
      <div className="px-4 py-3 bg-[#0B192C] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <MapPin className="w-4 h-4 text-blue-300 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight truncate">
              Northeast India Geospatial Hazard Map (8 States · {filteredStations.length} Corridors)
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* State Selector */}
          <select
            aria-label="Filter by NER State"
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value as NerState | 'ALL')}
            className="bg-[#16325B] text-white text-xs border border-blue-400/30 rounded px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="ALL">All 8 NER States</option>
            {NER_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {/* Risk Filter */}
          <select
            aria-label="Filter by Risk Level"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as WarningColor | 'ALL')}
            className="bg-[#16325B] text-white text-xs border border-blue-400/30 rounded px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="RED">RED — Critical</option>
            <option value="ORANGE">ORANGE — High</option>
            <option value="YELLOW">YELLOW — Moderate</option>
            <option value="GREEN">GREEN — Low</option>
          </select>

          {/* Map Layer Switcher */}
          <div className="inline-flex items-center bg-[#16325B] rounded p-0.5 border border-blue-400/25">
            {(['terrain', 'hybrid', 'roadmap'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setMapTypeId(type)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  mapTypeId === type ? 'bg-white text-[#0B192C]' : 'text-blue-100 hover:text-white'
                }`}
              >
                {type === 'terrain' ? 'Terrain' : type === 'hybrid' ? 'Satellite' : 'Roads'}
              </button>
            ))}
          </div>

          {/* Hazard Zone Circles Toggle */}
          <button
            type="button"
            onClick={() => setShowHazardZones((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
              showHazardZones
                ? 'bg-[#1D4ED8] border-blue-400 text-white'
                : 'bg-[#16325B] border-blue-400/30 text-blue-100 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Zones</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedState('ALL');
              setRiskFilter('ALL');
              setResetSignal((n) => n + 1);
            }}
            title="Reset view to all 8 NER states"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded bg-[#16325B] border border-blue-400/30 text-blue-100 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          {compact && onExpandFullMap && (
            <button
              type="button"
              onClick={onExpandFullMap}
              className="px-3 py-1.5 text-xs font-semibold rounded bg-white text-[#0B192C] hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Full Map Console
            </button>
          )}
        </div>
      </div>

      {/* Main Map + Inspector Layout */}
      <div className={compact ? 'block' : 'grid grid-cols-1 lg:grid-cols-12'}>
        {/* Map Canvas */}
        <div className={`relative ${compact ? 'h-[430px] w-full' : 'lg:col-span-8 h-[580px] w-full'}`}>
          {!apiKey ? (
            <div className="h-full w-full flex flex-col items-center justify-center bg-[#0F2442] text-white p-6 text-center">
              <Mountain className="w-8 h-8 text-blue-300 mb-2" />
              <p className="text-sm font-semibold">Google Maps API Key Not Configured</p>
              <p className="text-xs text-slate-300 mt-1 max-w-md">
                Enable Google Maps Platform to render the interactive Northeast India terrain and hazard markers.
              </p>
            </div>
          ) : (
            <APIProvider apiKey={apiKey} libraries={['marker']} language="en" region="IN">
              <MapLoadingNotice />
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={NER_CENTER}
                defaultZoom={NER_DEFAULT_ZOOM}
                mapTypeId={mapTypeId}
                gestureHandling="greedy"
                mapTypeControl={false}
                streetViewControl={false}
                fullscreenControl={!compact}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
              >
                <MapOverlaysAndCamera
                  stations={filteredStations}
                  selectedState={selectedState}
                  selectedStationId={selectedStationId}
                  showHazardZones={showHazardZones}
                  resetSignal={resetSignal}
                />

                {filteredStations.map((station) => (
                  <StationMarker
                    key={station.id}
                    station={station}
                    isSelected={station.id === selectedStationId}
                    onSelect={handleSelectMarker}
                    onAnalyzeWithAi={onAnalyzeWithAi}
                    showInfoWindow={openInfoWindowId === station.id}
                    onCloseInfoWindow={() => setOpenInfoWindowId(null)}
                  />
                ))}
              </GoogleMap>
            </APIProvider>
          )}

          {/* Clean Unboxed Legend Bar overlay at bottom-left */}
          <div className="absolute bottom-3 left-3 z-10 bg-white/95 backdrop-blur-xs border border-[#DCE4F0] rounded px-3 py-1.5 shadow-sm flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#0B192C]">
            <span className="font-semibold text-[11px] text-slate-500">Risk Legend:</span>
            {(['GREEN', 'YELLOW', 'ORANGE', 'RED'] as WarningColor[]).map((color) => {
              const m = WARNING_META[color];
              return (
                <span key={color} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: m.hex }}
                  />
                  <span className="font-medium">{m.level}</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Dedicated Station Inspector Side Panel (Full Map View) */}
        {!compact && selectedStation && (
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#DCE4F0] bg-white flex flex-col h-[580px] overflow-y-auto">
            <div className="p-4 border-b border-[#E5ECF6] bg-[#F8FAFD]">
              <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
                <span>
                  {selectedStation.state} · {selectedStation.district}
                </span>
                <span className="font-mono tabular-nums text-[11px]">
                  {selectedStation.lat.toFixed(3)}°N, {selectedStation.lng.toFixed(3)}°E
                </span>
              </div>
              <h3 className="text-base font-bold text-[#0B192C] mt-1 leading-snug">
                {selectedStation.name}
              </h3>
              <div className="mt-2 flex items-center justify-between">
                <RiskStatusInline
                  warningColor={selectedStation.warningColor}
                  riskLevel={selectedStation.riskLevel}
                  score={selectedStation.riskScore}
                />
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  Elev. {selectedStation.elevationM} m
                </span>
              </div>
            </div>

            <div className="p-4 space-y-4 flex-1">
              {/* Live Weather & Geotechnical Grid */}
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-[#0B192C]">Environmental & Slope Telemetry</span>
                  <span className="text-[11px] text-slate-500">{selectedStation.weatherSource}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 bg-[#F8FAFD] border border-[#E5ECF6] rounded">
                    <div className="text-[11px] text-slate-500">Rainfall Intensity</div>
                    <div className="text-lg font-mono font-semibold tabular-nums text-[#0B192C]">
                      {selectedStation.rainfallIntensityMmHr.toFixed(1)}
                      <span className="text-xs font-normal text-slate-500 ml-1">mm/hr</span>
                    </div>
                  </div>
                  <div className="p-2.5 bg-[#F8FAFD] border border-[#E5ECF6] rounded">
                    <div className="text-[11px] text-slate-500">7-Day Cumulative</div>
                    <div className="text-lg font-mono font-semibold tabular-nums text-[#0B192C]">
                      {selectedStation.cumulative7dRainMm.toFixed(1)}
                      <span className="text-xs font-normal text-slate-500 ml-1">mm</span>
                    </div>
                  </div>
                  <div className="p-2.5 bg-[#F8FAFD] border border-[#E5ECF6] rounded">
                    <div className="text-[11px] text-slate-500">Soil Moisture</div>
                    <div className="text-lg font-mono font-semibold tabular-nums text-[#0B192C]">
                      {selectedStation.soilMoisturePct}
                      <span className="text-xs font-normal text-slate-500 ml-1">%</span>
                    </div>
                  </div>
                  <div className="p-2.5 bg-[#F8FAFD] border border-[#E5ECF6] rounded">
                    <div className="text-[11px] text-slate-500">Slope Angle</div>
                    <div className="text-lg font-mono font-semibold tabular-nums text-[#0B192C]">
                      {selectedStation.slopeAngleDeg}
                      <span className="text-xs font-normal text-slate-500 ml-1">deg</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Explicitly Separated Simulated Sensor Block */}
              <div className="p-3 bg-[#F4F7FB] border border-[#DCE4F0] rounded">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-[#0B192C]">Ground Movement (Inclinometer)</span>
                  <span className="text-[11px] font-medium text-[#1D4ED8]">
                    {selectedStation.sensorSource}
                  </span>
                </div>
                <div className="flex items-baseline gap-4 mt-1">
                  <div className="text-lg font-mono font-semibold tabular-nums text-[#0B192C]">
                    {selectedStation.groundDisplacementMm.toFixed(1)}
                    <span className="text-xs font-normal text-slate-500 ml-1">mm cumulative</span>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-600">
                    +{selectedStation.displacementRateMmDay.toFixed(2)} mm/day
                  </div>
                </div>
              </div>

              {/* Geology & Soil */}
              <div className="text-xs space-y-1.5 pt-2 border-t border-[#E5ECF6]">
                <div>
                  <span className="text-slate-500">Soil Profile: </span>
                  <span className="font-medium text-[#0B192C]">{selectedStation.soilType}</span>
                </div>
                <div>
                  <span className="text-slate-500">Lithology: </span>
                  <span className="font-medium text-[#0B192C]">{selectedStation.lithologyCode}</span>
                </div>
                <div>
                  <span className="text-slate-500">24h Forecast Rain: </span>
                  <span className="font-mono tabular-nums font-medium text-[#0B192C]">
                    {selectedStation.forecast24hRainMm.toFixed(1)} mm
                  </span>
                  <span className="text-slate-400"> · </span>
                  <span className="text-slate-600">{selectedStation.weatherDescription}</span>
                </div>
              </div>

              {/* Affected Villages, Roads & Infrastructure */}
              <div className="space-y-2 pt-2 border-t border-[#E5ECF6] text-xs">
                <div className="font-semibold text-[#0B192C]">Exposed Settlements & Infrastructure</div>
                <div>
                  <span className="text-slate-500">Villages / Wards: </span>
                  <span className="text-[#0B192C]">{selectedStation.affectedVillages.join(', ')}</span>
                </div>
                <div>
                  <span className="text-slate-500">Roads & Rail: </span>
                  <span className="text-[#0B192C]">{selectedStation.affectedRoads.join('; ')}</span>
                </div>
                <div>
                  <span className="text-slate-500">Key Assets: </span>
                  <span className="text-[#0B192C]">
                    {selectedStation.criticalInfrastructure.join('; ')}
                  </span>
                </div>
              </div>
            </div>

            {onAnalyzeWithAi && (
              <div className="p-4 border-t border-[#E5ECF6] bg-[#F8FAFD]">
                <button
                  type="button"
                  onClick={() => onAnalyzeWithAi(selectedStation)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F2442] hover:bg-[#1D4ED8] rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Run AI Landslide Assessment for This Site</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
