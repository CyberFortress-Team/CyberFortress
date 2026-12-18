import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Laptop,
  Network,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { SocFramework, SocIncident, SocSeverity } from '../../types/soc';
import { RailTab } from './LeftIconRail';

interface IncidentResponseDrawerProps {
  isOpen: boolean;
  activeTab?: RailTab;
  drawerTitle: string;
  incidents: SocIncident[];
  selectedIncident: SocIncident | null;
  framework: SocFramework;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  severityFilter: 'All' | SocSeverity;
  onSeverityChange: (sev: 'All' | SocSeverity) => void;
  statusFilter?: 'All' | 'ACTIVE' | 'RESOLVED';
  onStatusChange?: (status: 'All' | 'ACTIVE' | 'RESOLVED') => void;
  onSelectIncident: (incident: SocIncident | null) => void;
  onClose: () => void;
  onExecuteAction: (
    incidentId: string,
    action: 'BLOCKED_IP' | 'ISOLATED_HOST' | 'MARKED_RESOLVED'
  ) => void;
}

const SEVERITIES: Array<'All' | SocSeverity> = ['All', 'Critical', 'High', 'Medium', 'Low'];
const STATUSES: Array<'All' | 'ACTIVE' | 'RESOLVED'> = ['All', 'ACTIVE', 'RESOLVED'];

const INITIAL_ENDPOINTS = [
  { id: 'EP-01', host: 'US-EAST-CORE-01', ip: '10.10.2.5', os: 'Ubuntu 24.04 LTS', region: 'North America', isolated: false },
  { id: 'EP-02', host: 'EU-CENTRAL-GW', ip: '10.24.8.12', os: 'Debian 12 Hardened', region: 'Europe', isolated: false },
  { id: 'EP-03', host: 'APAC-EDGE-SG1', ip: '10.42.1.18', os: 'RHEL 9.3', region: 'Asia-Pacific', isolated: false },
  { id: 'EP-04', host: 'ME-VAULT-DXB', ip: '10.88.4.22', os: 'Windows Server 2022', region: 'Middle East', isolated: false },
  { id: 'EP-05', host: 'CORP-FINANCE-WS04', ip: '10.14.9.104', os: 'Windows 11 Enterprise', region: 'North America', isolated: false },
];

const INITIAL_RULES = [
  { id: 'FW-101', name: 'Block Known Tor Exit Nodes', target: 'ANY -> Edge WAF (443)', action: 'DENY', enabled: true },
  { id: 'WAF-204', name: 'SQLi Payload Inspection (/api/v2/*)', target: '0.0.0.0/0 -> /api/v2/auth', action: 'BLOCK', enabled: true },
  { id: 'IPS-309', name: 'SMB Lateral Encryption Drop', target: 'LAN -> TCP/445', action: 'DROP', enabled: true },
  { id: 'BGP-412', name: 'Anycast UDP Amplification Scrubbing', target: 'UDP 53/123 -> Edge LB', action: 'MITIGATE', enabled: true },
  { id: 'SSH-508', name: 'Rate-Limit Brute Force (>15 req/min)', target: 'EXT -> TCP/22', action: 'THROTTLE', enabled: false },
];

export const IncidentResponseDrawer: React.FC<IncidentResponseDrawerProps> = ({
  isOpen,
  activeTab = 'siem',
  drawerTitle,
  incidents,
  selectedIncident,
  framework,
  searchQuery,
  onSearchChange,
  severityFilter,
  onSeverityChange,
  statusFilter = 'All',
  onStatusChange,
  onSelectIncident,
  onClose,
  onExecuteAction,
}) => {
  const [endpoints, setEndpoints] = useState(INITIAL_ENDPOINTS);
  const [rules, setRules] = useState(INITIAL_RULES);

  const handleBackOrClose = () => {
    if (selectedIncident) {
      onSelectIncident(null);
    } else {
      onClose();
    }
  };

  useEffect(() => {
    if (!isOpen && !selectedIncident) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedIncident) {
          onSelectIncident(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, selectedIncident, onSelectIncident, onClose]);

  if (!isOpen && !selectedIncident) return null;

  const isResolved = selectedIncident?.status === 'RESOLVED';

  const getControlCode = (inc: SocIncident) => {
    if (framework === 'NIST CSF') return inc.nistControl;
    if (framework === 'ISO 27001') return inc.isoControl;
    return inc.mitreId;
  };

  return (
    <div
      onClick={() => {
        onSelectIncident(null);
        onClose();
      }}
      className="fixed inset-0 z-[9999] flex justify-end bg-black/65 backdrop-blur-sm cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl h-full bg-[#0a0f1a] border-l border-white/10 shadow-2xl p-5 flex flex-col justify-between gap-4 overflow-hidden cursor-default"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleBackOrClose}
              className="p-2 rounded-lg bg-white/5 hover:bg-[#00e5ff]/15 border border-white/10 hover:border-[#00e5ff]/40 text-slate-200 hover:text-[#00e5ff] transition-colors cursor-pointer"
              title={selectedIncident ? 'Back to List' : 'Back to Dashboard'}
              aria-label={selectedIncident ? 'Back to List' : 'Back to Dashboard'}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-[15px] font-semibold text-[#f8fafc]">
                {selectedIncident
                  ? `Incident Response — ${selectedIncident.id}`
                  : drawerTitle}
              </h2>
              <p className="text-[11px] text-[#94a3b8]">
                {selectedIncident
                  ? `${selectedIncident.attackVector} from ${selectedIncident.sourceIp}`
                  : `${incidents.length} telemetry events matching active filters`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onSelectIncident(null);
              onClose();
            }}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Close Drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* View A: Selected Incident Detail & Containment Actions */}
        {selectedIncident ? (
          <>
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-tech">
                <div className="p-3 rounded-xl bg-[#05080f] border border-white/8">
                  <div className="text-[#94a3b8] text-[10px]">SOURCE IP / ORIGIN</div>
                  <div className="text-[#f8fafc] font-bold mt-0.5">
                    {selectedIncident.sourceIp}
                  </div>
                  <div className="text-[#00e5ff] text-[11px]">
                    {selectedIncident.sourceCountry}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#05080f] border border-white/8">
                  <div className="text-[#94a3b8] text-[10px]">TARGET ASSET</div>
                  <div className="text-[#f8fafc] font-bold mt-0.5 break-all">
                    {selectedIncident.target}
                  </div>
                  <div className="text-[#94a3b8] text-[11px]">
                    {selectedIncident.region}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#05080f] border border-white/8">
                  <div className="text-[#94a3b8] text-[10px]">MITRE ATT&amp;CK</div>
                  <div className="text-amber-300 font-bold mt-0.5">
                    {selectedIncident.mitreId}
                  </div>
                  <div className="text-slate-300 text-[11px]">
                    {selectedIncident.mitreTactic}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#05080f] border border-white/8">
                  <div className="text-[#94a3b8] text-[10px]">COMPLIANCE</div>
                  <div className="text-[#00e5ff] font-bold mt-0.5">
                    NIST: {selectedIncident.nistControl}
                  </div>
                  <div className="text-slate-300 text-[11px]">
                    ISO: {selectedIncident.isoControl}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#05080f] border border-white/8">
                <div className="flex items-center gap-2 text-xs font-mono-tech font-semibold mb-1">
                  {isResolved ? (
                    <ShieldCheck className="w-4 h-4 text-[#20d6a1]" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-[#ff2a5f]" />
                  )}
                  <span className={isResolved ? 'text-[#20d6a1]' : 'text-[#ff2a5f]'}>
                    {isResolved ? 'INCIDENT RESOLVED' : `${selectedIncident.severity.toUpperCase()} ALERT`}
                  </span>
                </div>
                <p className="text-[13px] text-slate-100">{selectedIncident.event}</p>
              </div>

              <div>
                <div className="text-[11px] font-mono-tech text-[#94a3b8] uppercase mb-1.5">
                  Packet &amp; Telemetry Payload
                </div>
                <pre className="p-3.5 rounded-xl bg-[#05080f] border border-white/8 text-[11px] font-mono-tech text-[#00e5ff] whitespace-pre-wrap break-all leading-relaxed">
                  {selectedIncident.packetPayload}
                </pre>
              </div>
            </div>

            <div className="border-t border-white/10 pt-3 space-y-2 shrink-0">
              {isResolved ? (
                <div className="p-3 rounded-xl bg-[#20d6a1]/15 border border-[#20d6a1]/40 text-xs font-mono-tech text-[#20d6a1] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Mitigated ({selectedIncident.resolutionAction?.replace('_', ' ')}). Threat arc cleared.
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onExecuteAction(selectedIncident.id, 'BLOCKED_IP')}
                    className="py-2 px-3 rounded-xl bg-[#ff2a5f]/20 hover:bg-[#ff2a5f]/30 text-white border border-[#ff2a5f]/50 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5 text-[#ff2a5f]" />
                    Block Source IP
                  </button>
                  <button
                    type="button"
                    onClick={() => onExecuteAction(selectedIncident.id, 'ISOLATED_HOST')}
                    className="py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/45 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Laptop className="w-3.5 h-3.5 text-amber-300" />
                    Isolate Host
                  </button>
                  <button
                    type="button"
                    onClick={() => onExecuteAction(selectedIncident.id, 'MARKED_RESOLVED')}
                    className="py-2 px-3 rounded-xl bg-[#20d6a1]/20 hover:bg-[#20d6a1]/30 text-[#20d6a1] border border-[#20d6a1]/45 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Resolve Incident
                  </button>
                </div>
              )}
            </div>
          </>
        ) : activeTab === 'endpoints' ? (
          /* View C: Protected Endpoints & Host Telemetry */
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {endpoints.map((ep) => (
              <div
                key={ep.id}
                className="p-3.5 rounded-xl bg-[#05080f] border border-white/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Laptop className="w-4 h-4 text-[#00e5ff] shrink-0" />
                    <span className="text-[13px] font-semibold font-mono-tech text-[#f8fafc] truncate">
                      {ep.host}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono-tech font-semibold ${
                        ep.isolated
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-400/35'
                          : 'bg-[#20d6a1]/15 text-[#20d6a1] border border-[#20d6a1]/35'
                      }`}
                    >
                      {ep.isolated ? 'ISOLATED' : 'PROTECTED'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono-tech text-[#94a3b8] mt-1">
                    {ep.ip} • {ep.os} • {ep.region}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEndpoints((prev) =>
                      prev.map((item) =>
                        item.id === ep.id ? { ...item, isolated: !item.isolated } : item
                      )
                    )
                  }
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                    ep.isolated
                      ? 'bg-[#20d6a1]/15 text-[#20d6a1] border-[#20d6a1]/40 hover:bg-[#20d6a1]/25'
                      : 'bg-amber-500/15 text-amber-300 border-amber-400/40 hover:bg-amber-500/25'
                  }`}
                >
                  {ep.isolated ? 'Restore Host' : 'Isolate Host'}
                </button>
              </div>
            ))}
          </div>
        ) : activeTab === 'rules' ? (
          /* View D: Active Firewall & Network Rules */
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="p-3.5 rounded-xl bg-[#05080f] border border-white/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Network className="w-4 h-4 text-[#00e5ff] shrink-0" />
                    <span className="text-[12.5px] font-semibold text-[#f8fafc] truncate">
                      {rule.id}: {rule.name}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono-tech text-[#94a3b8] mt-1">
                    {rule.target} • <span className="text-[#00e5ff]">{rule.action}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setRules((prev) =>
                      prev.map((r) =>
                        r.id === rule.id ? { ...r, enabled: !r.enabled } : r
                      )
                    )
                  }
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                    rule.enabled
                      ? 'bg-[#20d6a1]/15 text-[#20d6a1] border-[#20d6a1]/40 hover:bg-[#20d6a1]/25'
                      : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
                  }`}
                >
                  {rule.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          /* View B: Live SIEM Event Stream Table */
          <div className="flex-1 flex flex-col min-h-0 gap-3">
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-[11px] top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search IP, MITRE ID, target..."
                  className="soc-drawer-search"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {SEVERITIES.map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => onSeverityChange(sev)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                      severityFilter === sev
                        ? 'bg-[#00e5ff]/15 text-[#00e5ff] border-[#00e5ff]/45'
                        : 'bg-[#05080f] text-slate-400 border-white/8 hover:text-slate-200'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>

              {onStatusChange && (
                <div className="flex gap-1">
                  {STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onStatusChange(st)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                        statusFilter === st
                          ? 'bg-[#20d6a1]/15 text-[#20d6a1] border-[#20d6a1]/45'
                          : 'bg-[#05080f] text-slate-400 border-white/8 hover:text-slate-200'
                      }`}
                    >
                      {st === 'All' ? 'All Status' : st}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-auto rounded-xl border border-white/8 bg-[#05080f]">
              <table className="w-full text-left border-collapse text-[11px] font-mono-tech">
                <thead className="sticky top-0 bg-[#0a0f1a] border-b border-white/8 text-[10px] text-[#94a3b8] z-10">
                  <tr>
                    <th className="py-2 px-3">TIME</th>
                    <th className="py-2 px-3">SEVERITY</th>
                    <th className="py-2 px-3">SOURCE IP</th>
                    <th className="py-2 px-3">CONTROL</th>
                    <th className="py-2 px-3">EVENT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {incidents.map((inc) => {
                    const resolved = inc.status === 'RESOLVED';
                    const badge = resolved
                      ? 'text-[#20d6a1] bg-[#20d6a1]/10 border-[#20d6a1]/30'
                      : inc.severity === 'Critical'
                      ? 'text-[#ff2a5f] bg-[#ff2a5f]/15 border-[#ff2a5f]/40'
                      : inc.severity === 'High'
                      ? 'text-orange-300 bg-orange-500/15 border-orange-400/35'
                      : inc.severity === 'Medium'
                      ? 'text-amber-300 bg-amber-500/10 border-amber-400/30'
                      : 'text-[#00e5ff] bg-[#00e5ff]/10 border-[#00e5ff]/30';
                    return (
                      <tr
                        key={inc.id}
                        onClick={() => onSelectIncident(inc)}
                        className="hover:bg-white/5 cursor-pointer transition-colors"
                      >
                        <td className="py-2 px-3 text-slate-400 whitespace-nowrap">
                          {inc.timestamp}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold uppercase ${badge}`}>
                            {resolved ? 'RESOLVED' : inc.severity}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-200 whitespace-nowrap">
                          {inc.sourceIp}
                        </td>
                        <td className="py-2 px-3 text-[#00e5ff] whitespace-nowrap">
                          {getControlCode(inc).split(' ')[0]}
                        </td>
                        <td className="py-2 px-3 text-slate-300 max-w-[180px] truncate">
                          {inc.event}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
