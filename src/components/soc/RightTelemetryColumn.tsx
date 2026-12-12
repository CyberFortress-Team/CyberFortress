import React from 'react';
import { ChevronRight } from 'lucide-react';
import { SocSeverity } from '../../types/soc';

interface RightTelemetryColumnProps {
  activeThreatSources: number;
  totalEventsCount: number;
  volumeBars: number[];
  highRiskCount: number;
  mediumCount: number;
  lowCount: number;
  resolvedCount: number;
  isAttackWave: boolean;
  onOpenRadar?: () => void;
  onOpenVolume?: () => void;
  onOpenSeverity?: (severity: 'All' | SocSeverity, status?: 'All' | 'ACTIVE' | 'RESOLVED') => void;
}

const VOLUME_LABELS = ['02:00', '04:00', '06:00', '08:00', '10:00', '12:00'];

const CONFIDENCE_BARS = [
  { label: 'Malware Classification', pct: 97, color: 'bg-[#00e5ff]' },
  { label: 'Anomaly Detection', pct: 94, color: 'bg-[#f59e0b]' },
  { label: 'Threat Attribution', pct: 99, color: 'bg-[#14b8a6]' },
];

export const RightTelemetryColumn: React.FC<RightTelemetryColumnProps> = ({
  activeThreatSources,
  totalEventsCount,
  volumeBars,
  highRiskCount,
  mediumCount,
  lowCount,
  resolvedCount,
  isAttackWave,
  onOpenRadar,
  onOpenVolume,
  onOpenSeverity,
}) => {
  const clampedSources = Math.min(2000, Math.max(0, activeThreatSources));
  const gaugePct = clampedSources / 2000;
  const arcLength = 219.9; // pi * 70
  const dashOffset = arcLength * (1 - gaugePct);

  const maxBar = Math.max(...volumeBars, 100);

  return (
    <div className="flex flex-col gap-[14px] h-full min-h-0">
      {/* 1. Top Card — Simulated Threat Sources */}
      <div
        role="button"
        tabIndex={0}
        onClick={onOpenRadar}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onOpenRadar?.();
        }}
        title="Click to inspect active threat sources"
        className="soc-card px-[18px] py-[16px] flex flex-col justify-between shrink-0 cursor-pointer hover:border-[#00e5ff]/40 group"
      >
        <div className="flex items-center justify-between gap-2 mb-[10px]">
          <h3 className="soc-card-title text-[#e2e8f0] m-0! flex items-center gap-1">
            Simulated Threat Sources
            <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#00e5ff] transition-colors" />
          </h3>
          <span
            className={`px-2 py-0.5 rounded-full text-[10.5px] font-mono-tech font-semibold shrink-0 ${
              isAttackWave
                ? 'bg-[#ff2a5f]/15 text-[#ff2a5f] border border-[#ff2a5f]/35'
                : 'bg-[#00e5ff]/10 text-[#00e5ff] border border-[#00e5ff]/25'
            }`}
          >
            {isAttackWave ? 'ELEVATED' : 'LIVE'}
          </span>
        </div>

        <div className="flex flex-col items-center pt-1 pb-1">
          <svg viewBox="0 0 180 88" className="w-44 h-[78px] overflow-visible">
            <path
              d="M 20 80 A 70 70 0 0 1 160 80"
              fill="none"
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M 20 80 A 70 70 0 0 1 160 80"
              fill="none"
              stroke={isAttackWave ? '#ff2a5f' : '#00e5ff'}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={arcLength}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.3s ease' }}
            />
          </svg>
          <div className="-mt-8 text-center">
            <div className="soc-kpi-value font-mono-tech text-[#f8fafc] tabular-nums">
              {activeThreatSources.toLocaleString()}
            </div>
            <div className="text-[11.5px] text-[#94a3b8] mt-1">
              Simulated Sources
            </div>
          </div>
        </div>
      </div>

      {/* 2. Middle Card — Event Volume */}
      <div
        role="button"
        tabIndex={0}
        onClick={onOpenVolume}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onOpenVolume?.();
        }}
        title="Click to inspect Attack Volume SIEM events"
        className="soc-card px-[18px] py-[16px] flex flex-col justify-between shrink-0 cursor-pointer hover:border-[#00e5ff]/40 group"
      >
        <div className="flex items-baseline justify-between gap-2 mb-[10px]">
          <h3 className="soc-card-title text-[#e2e8f0] m-0! flex items-center gap-1">
            Event Volume
            <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#00e5ff] transition-colors" />
          </h3>
          <div className="text-right shrink-0">
            <span className="text-[14px] font-bold font-mono-tech text-[#f8fafc] tabular-nums">
              {totalEventsCount.toLocaleString()}
            </span>{' '}
            <span className="text-[11px] text-[#94a3b8]">Events</span>
          </div>
        </div>

        {/* Multi-bar cyan-teal frequency chart */}
        <div className="h-[78px] flex items-end justify-between gap-1.5 pt-1">
          {volumeBars.map((val, idx) => {
            const pct = Math.max(16, Math.round((val / maxBar) * 100));
            const isPeak = idx === volumeBars.length - 1 && isAttackWave;
            return (
              <div key={idx} className="flex-1 h-full flex items-end">
                <div
                  className={`w-full rounded-t-sm transition-all duration-300 group-hover:brightness-110 ${
                    isPeak
                      ? 'bg-gradient-to-t from-[#ff2a5f]/70 to-[#ff2a5f]'
                      : idx % 2 === 0
                      ? 'bg-gradient-to-t from-[#0e7490]/60 to-[#00e5ff]'
                      : 'bg-gradient-to-t from-[#0f766e]/60 to-[#14b8a6]'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
            );
          })}
        </div>

        <div className="flex justify-between text-[10px] font-mono-tech text-[#94a3b8] pt-2 border-t border-white/5 mt-2">
          {VOLUME_LABELS.map((lbl) => (
            <span key={lbl}>{lbl}</span>
          ))}
        </div>
      </div>

      {/* 3. Bottom Card — Event Severity & Classification Confidence */}
      <div className="soc-card px-[18px] py-[16px] flex-1 min-h-0 flex flex-col justify-between gap-3.5">
        <div>
          <div className="flex items-center justify-between gap-2 mb-[10px]">
            <h3 className="soc-card-title text-[#e2e8f0] m-0!">
              Event Severity
            </h3>
            <button
              type="button"
              onClick={() => onOpenSeverity?.('All', 'All')}
              className="text-[11px] text-[#00e5ff] hover:underline shrink-0 cursor-pointer"
            >
              Live Triage →
            </button>
          </div>

          {/* 2x2 Clickable Mini Severity Boxes */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenSeverity?.('Critical', 'ACTIVE')}
              className="rounded-lg bg-[#05080f]/80 hover:bg-[#ff2a5f]/10 border border-white/8 hover:border-[#ff2a5f]/40 px-[12px] py-[10px] flex items-center justify-between gap-1.5 transition-colors cursor-pointer text-left"
            >
              <span className="text-[11.5px] text-[#94a3b8] truncate">High Risk</span>
              <span className="text-[13px] font-bold font-mono-tech text-[#ff2a5f] tabular-nums shrink-0">
                {highRiskCount.toLocaleString()}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSeverity?.('Medium', 'ACTIVE')}
              className="rounded-lg bg-[#05080f]/80 hover:bg-amber-500/10 border border-white/8 hover:border-amber-400/40 px-[12px] py-[10px] flex items-center justify-between gap-1.5 transition-colors cursor-pointer text-left"
            >
              <span className="text-[11.5px] text-[#94a3b8] truncate">Medium</span>
              <span className="text-[13px] font-bold font-mono-tech text-amber-300 tabular-nums shrink-0">
                {mediumCount.toLocaleString()}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSeverity?.('Low', 'All')}
              className="rounded-lg bg-[#05080f]/80 hover:bg-[#00e5ff]/10 border border-white/8 hover:border-[#00e5ff]/40 px-[12px] py-[10px] flex items-center justify-between gap-1.5 transition-colors cursor-pointer text-left"
            >
              <span className="text-[11.5px] text-[#94a3b8] truncate">Low</span>
              <span className="text-[13px] font-bold font-mono-tech text-[#00e5ff] tabular-nums shrink-0">
                {lowCount.toLocaleString()}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSeverity?.('All', 'RESOLVED')}
              className="rounded-lg bg-[#05080f]/80 hover:bg-[#20d6a1]/10 border border-white/8 hover:border-[#20d6a1]/40 px-[12px] py-[10px] flex items-center justify-between gap-1.5 transition-colors cursor-pointer text-left"
            >
              <span className="text-[11.5px] text-[#94a3b8] truncate">Resolved</span>
              <span className="text-[13px] font-bold font-mono-tech text-[#20d6a1] tabular-nums shrink-0">
                {resolvedCount.toLocaleString()}
              </span>
            </button>
          </div>
        </div>

        {/* Classification Confidence Progress Bars */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenSeverity?.('All', 'All')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onOpenSeverity?.('All', 'All');
          }}
          className="space-y-2.5 pt-3 border-t border-white/8 cursor-pointer hover:opacity-95"
          title="Click to inspect AI Triage Logs"
        >
          <div className="text-[12.5px] font-semibold text-[#e2e8f0]">Classification Confidence</div>
          {CONFIDENCE_BARS.map((bar) => (
            <div key={bar.label}>
              <div className="flex justify-between text-[11.5px] mb-1 gap-2">
                <span className="text-[#94a3b8] truncate">{bar.label}</span>
                <span className="font-mono-tech font-semibold text-[#f8fafc] shrink-0">
                  {bar.pct}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#05080f] overflow-hidden">
                <div
                  className={`h-full rounded-full ${bar.color}`}
                  style={{ width: `${bar.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
