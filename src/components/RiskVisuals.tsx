import type { RiskLevel, WarningColor } from '../types';

export const WARNING_META: Record<
  WarningColor,
  {
    level: RiskLevel;
    protocolTitle: string;
    shortDirective: string;
    hex: string;
    borderHex: string;
    textClass: string;
    surfaceClass: string;
    barClass: string;
    symbol: string;
  }
> = {
  GREEN: {
    level: 'Low',
    protocolTitle: 'GREEN — Normal Conditions',
    shortDirective: 'Normal conditions',
    hex: '#15803D',
    borderHex: '#166534',
    textClass: 'text-[#15803D]',
    surfaceClass: 'bg-[#F0FDF4] border-[#BBF7D0]',
    barClass: 'bg-[#15803D]',
    symbol: '●',
  },
  YELLOW: {
    level: 'Moderate',
    protocolTitle: 'YELLOW — Be Alert',
    shortDirective: 'Be alert',
    hex: '#CA8A04',
    borderHex: '#854D0E',
    textClass: 'text-[#A16207]',
    surfaceClass: 'bg-[#FEFCE8] border-[#FDE68A]',
    barClass: 'bg-[#CA8A04]',
    symbol: '▲',
  },
  ORANGE: {
    level: 'High',
    protocolTitle: 'ORANGE — High Landslide Risk',
    shortDirective: 'High landslide risk',
    hex: '#EA580C',
    borderHex: '#9A3412',
    textClass: 'text-[#C2410C]',
    surfaceClass: 'bg-[#FFF7ED] border-[#FDBA74]',
    barClass: 'bg-[#EA580C]',
    symbol: '▲',
  },
  RED: {
    level: 'Critical',
    protocolTitle: 'RED — Critical Warning',
    shortDirective: 'Critical warning',
    hex: '#DC2626',
    borderHex: '#991B1B',
    textClass: 'text-[#B91C1C]',
    surfaceClass: 'bg-[#FEF2F2] border-[#FCA5A5]',
    barClass: 'bg-[#DC2626]',
    symbol: '✖',
  },
};

export function NerBrandEmblem({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill="#16325B" />
      <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="7.25" stroke="#3B82F6" strokeOpacity="0.45" strokeWidth="1.5" />
      {/* Himalayan / Purvanchal ridge contour */}
      <path
        d="M5 25L13.5 13L19.5 20.5L24.5 14.5L31 25H5Z"
        fill="#FFFFFF"
        fillOpacity="0.92"
      />
      {/* Slope fault / early-warning telemetry wave */}
      <path
        d="M6 28.5H13L15.5 25L18.5 30L21.5 26.5L23.5 28.5H30"
        stroke="#60A5FA"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Radar beacon point */}
      <circle cx="24.5" cy="10.5" r="2.2" fill="#F59E0B" />
    </svg>
  );
}

export function RiskStatusInline({
  warningColor,
  riskLevel,
  score,
}: {
  warningColor: WarningColor;
  riskLevel: RiskLevel;
  score?: number;
}) {
  const meta = WARNING_META[warningColor];
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${meta.textClass}`}>
      <span aria-hidden="true" className="text-[11px] leading-none">
        {meta.symbol}
      </span>
      <span>{warningColor}</span>
      <span className="text-slate-400 font-normal" aria-hidden="true">
        /
      </span>
      <span className="font-medium">{riskLevel}</span>
      {typeof score === 'number' && (
        <span className="font-mono tabular-nums text-xs text-slate-600 ml-0.5">({score})</span>
      )}
    </span>
  );
}
