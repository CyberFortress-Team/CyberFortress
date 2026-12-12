import React from 'react';
import { FilterX } from 'lucide-react';
import { TimelineBucket } from '../../types/soc';

interface ThreatActivityTimelineProps {
  buckets: TimelineBucket[];
  selectedBucket: string | null;
  onSelectBucket: (label: string | null) => void;
}

export const ThreatActivityTimeline: React.FC<ThreatActivityTimelineProps> = ({
  buckets,
  selectedBucket,
  onSelectBucket,
}) => {
  const maxAttack = Math.max(
    ...buckets.map((b) => Math.max(b.attackCount, b.telemetryBaseline)),
    100
  );

  return (
    <div className="soc-card p-3.5 h-[150px] flex flex-col justify-between shrink-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[12.5px] font-medium text-slate-200">
          Threat Activity Timeline
        </h3>
        {selectedBucket ? (
          <button
            type="button"
            onClick={() => onSelectBucket(null)}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#00f0ff]/15 text-[#00f0ff] border border-[#00f0ff]/35 text-[10px] font-mono-tech hover:bg-[#00f0ff]/25 transition-colors"
          >
            <FilterX className="w-2.5 h-2.5" />
            {selectedBucket}
          </button>
        ) : (
          <span className="text-[11px] text-slate-500">Click bar to filter</span>
        )}
      </div>

      {/* Compact Dual-Tone Vertical Bar Chart */}
      <div className="h-[92px] flex items-end justify-between gap-1.5 pt-2">
        {buckets.map((bucket) => {
          const attackPct = Math.max(14, Math.round((bucket.attackCount / maxAttack) * 100));
          const basePct = Math.max(10, Math.round((bucket.telemetryBaseline / maxAttack) * 100));
          const isSelected = selectedBucket === bucket.label;
          const barColor = bucket.isSpike
            ? 'bg-gradient-to-t from-[#ff2a5f] to-[#ff6b8b]'
            : 'bg-gradient-to-t from-[#0284c7] to-[#00f0ff]';

          return (
            <button
              key={bucket.id}
              type="button"
              onClick={() => onSelectBucket(isSelected ? null : bucket.label)}
              title={`${bucket.label} — ${bucket.attackCount} events`}
              className={`group flex-1 h-full flex flex-col justify-end items-center gap-1 rounded px-0.5 py-0.5 transition-all cursor-pointer ${
                isSelected ? 'bg-[#00f0ff]/15 ring-1 ring-[#00f0ff]/70' : 'hover:bg-white/5'
              }`}
            >
              <div className="w-full h-full flex items-end justify-center gap-[2px]">
                <div
                  className="w-1 rounded-t bg-slate-700/70 transition-all duration-300"
                  style={{ height: `${basePct}%` }}
                />
                <div
                  className={`w-2 rounded-t ${barColor} transition-all duration-300 group-hover:brightness-125`}
                  style={{ height: `${attackPct}%` }}
                />
              </div>
              <span className="text-[9px] font-mono-tech text-slate-500 group-hover:text-slate-200 leading-none">
                {bucket.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
