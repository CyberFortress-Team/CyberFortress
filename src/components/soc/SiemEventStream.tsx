import React from 'react';
import { Search } from 'lucide-react';
import { SocFramework, SocIncident, SocSeverity } from '../../types/soc';

interface SiemEventStreamProps {
  incidents: SocIncident[];
  searchQuery: string;
  onSearchChange: (val: string) => void;
  severityFilter: 'All' | SocSeverity;
  onSeverityChange: (sev: 'All' | SocSeverity) => void;
  framework: SocFramework;
  onSelectIncident: (incident: SocIncident) => void;
}

const SEVERITIES: Array<'All' | SocSeverity> = ['All', 'Critical', 'High', 'Medium', 'Low'];

export const SiemEventStream: React.FC<SiemEventStreamProps> = ({
  incidents,
  searchQuery,
  onSearchChange,
  severityFilter,
  onSeverityChange,
  framework,
  onSelectIncident,
}) => {
  const getFrameworkCode = (inc: SocIncident) => {
    if (framework === 'NIST CSF') return inc.nistControl.split(' ')[0];
    if (framework === 'ISO 27001') return inc.isoControl.split(' ')[0];
    return inc.mitreId;
  };

  return (
    <div className="soc-card p-3.5 flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between gap-2 mb-2.5 shrink-0">
        <h3 className="text-[12.5px] font-medium text-slate-200">
          Live SIEM Event Stream
        </h3>
        <span className="text-[11px] font-mono-tech text-slate-500">
          {incidents.length} events
        </span>
      </div>

      {/* Compact Search + Severity Pills */}
      <div className="space-y-2 mb-2.5 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search IP, MITRE, event..."
            className="w-full bg-[#060911] border border-white/10 focus:border-[#00f0ff]/60 rounded-lg pl-8 pr-2.5 py-1.5 text-[11px] font-mono-tech text-slate-200 placeholder-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {SEVERITIES.map((sev) => {
            const active = severityFilter === sev;
            return (
              <button
                key={sev}
                type="button"
                onClick={() => onSeverityChange(sev)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono-tech font-medium transition-colors border cursor-pointer ${
                  active
                    ? 'bg-[#00f0ff]/15 text-[#00f0ff] border-[#00f0ff]/50'
                    : 'bg-[#060911] text-slate-400 border-white/8 hover:text-slate-200'
                }`}
              >
                {sev}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Compact Table */}
      <div className="flex-1 min-h-0 overflow-auto rounded-lg border border-white/8 bg-[#060911]/80">
        <table className="w-full text-left border-collapse text-[11px] font-mono-tech">
          <thead className="sticky top-0 bg-[#0b111e] border-b border-white/8 text-[10px] text-slate-500 z-10">
            <tr>
              <th className="py-1.5 px-2 font-medium">TIME</th>
              <th className="py-1.5 px-2 font-medium">SEV</th>
              <th className="py-1.5 px-2 font-medium">SOURCE IP</th>
              <th className="py-1.5 px-2 font-medium">ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {incidents.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-slate-500 text-[11px]">
                  No matching SIEM events.
                </td>
              </tr>
            ) : (
              incidents.map((inc) => {
                const isResolved = inc.status === 'RESOLVED';
                const sevClass = isResolved
                  ? 'text-[#20d6a1] bg-[#20d6a1]/10 border-[#20d6a1]/30'
                  : inc.severity === 'Critical'
                  ? 'text-[#ff2a5f] bg-[#ff2a5f]/15 border-[#ff2a5f]/40'
                  : inc.severity === 'High'
                  ? 'text-orange-300 bg-orange-500/15 border-orange-400/30'
                  : inc.severity === 'Medium'
                  ? 'text-amber-300 bg-amber-500/10 border-amber-400/25'
                  : 'text-[#00f0ff] bg-[#00f0ff]/10 border-[#00f0ff]/25';

                return (
                  <tr
                    key={inc.id}
                    onClick={() => onSelectIncident(inc)}
                    title={`${inc.event} — Click to triage`}
                    className="hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <td className="py-1.5 px-2 text-slate-400 whitespace-nowrap">
                      {inc.timestamp.slice(0, 5)}
                    </td>
                    <td className="py-1.5 px-2 whitespace-nowrap">
                      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold uppercase ${sevClass}`}>
                        {isResolved ? 'RES' : inc.severity.slice(0, 4)}
                      </span>
                    </td>
                    <td className="py-1.5 px-2 text-slate-200 whitespace-nowrap">
                      <div>{inc.sourceIp}</div>
                      <div className="text-[9px] text-slate-500 truncate max-w-[115px]">
                        {inc.attackVector}
                      </div>
                    </td>
                    <td className="py-1.5 px-2 text-[#00f0ff] whitespace-nowrap">
                      {getFrameworkCode(inc)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
