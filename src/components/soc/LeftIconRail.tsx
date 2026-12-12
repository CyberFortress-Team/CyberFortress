import React from 'react';
import {
  AlertTriangle,
  Globe,
  LayoutGrid,
  Laptop,
  Network,
  Terminal,
} from 'lucide-react';

export type RailTab = 'overview' | 'alerts' | 'siem' | 'map' | 'endpoints' | 'rules';

interface LeftIconRailProps {
  activeTab: RailTab;
  criticalCount: number;
  onSelectTab: (tab: RailTab) => void;
}

const RAIL_ITEMS: Array<{ id: RailTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview Grid', icon: LayoutGrid },
  { id: 'alerts', label: 'Critical Alerts', icon: AlertTriangle },
  { id: 'siem', label: 'Live SIEM Logs', icon: Terminal },
  { id: 'map', label: 'Threat Map', icon: Globe },
  { id: 'endpoints', label: 'Endpoints', icon: Laptop },
  { id: 'rules', label: 'Network Rules', icon: Network },
];

export const LeftIconRail: React.FC<LeftIconRailProps> = ({
  activeTab,
  criticalCount,
  onSelectTab,
}) => {
  return (
    <aside className="soc-card w-[48px] py-3.5 flex flex-col items-center justify-between shrink-0 h-full overflow-visible!">
      <div className="flex flex-col items-center gap-2.5">
        {RAIL_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              title={item.label}
              aria-label={item.label}
              className={`group relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#00e5ff]/15 text-[#00e5ff] border border-[#00e5ff]/35'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.id === 'alerts' && criticalCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#ff2a5f]" />
              )}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full ml-2.5 px-2.5 py-1 rounded-md bg-[#0a0f1a] border border-white/15 text-[11px] font-medium text-slate-100 whitespace-nowrap shadow-xl z-30">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      <div
        className="w-2.5 h-2.5 rounded-full bg-[#20d6a1] shadow-[0_0_8px_#20d6a1]"
        title="Sentinel Telemetry Engine Online"
      />
    </aside>
  );
};
