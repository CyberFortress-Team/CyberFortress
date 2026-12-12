import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Zap,
} from 'lucide-react';
import {
  INITIAL_SOC_INCIDENTS,
  INITIAL_TIMELINE_BUCKETS,
  generateTelemetryEvent,
} from '../data/socMockData';
import {
  BackendSocEventRecord,
  SOC_TELEMETRY_EVENT,
  dispatchSocEvent,
  fetchBackendSocEvents,
  updateBackendSocEventStatus,
} from '../utils/socTelemetry';
import { UserStats } from '../types';
import {
  SocFilters,
  SocFramework,
  SocIncident,
  SocRegion,
  SocSeverity,
  SocTeam,
  SocTimeRange,
  TimelineBucket,
} from '../types/soc';
import { IncidentResponseDrawer } from './soc/IncidentResponseDrawer';
import { LeftIconRail, RailTab } from './soc/LeftIconRail';
import { RightTelemetryColumn } from './soc/RightTelemetryColumn';
import { ThreatGlobe3D } from './soc/ThreatGlobe3D';

interface SocDashboardViewProps {
  stats: UserStats;
  onBackToDashboard: () => void;
  onUpdateStats: (newStats: Partial<UserStats>) => void;
}

const BASE_SECURITY_SCORE = 98;
const BASE_THREATS_BLOCKED = 14872;
const BASE_PROTECTED_DEVICES = 24389;
const BASE_ACTIVE_INCIDENTS = 38;
const BASE_THREAT_SOURCES = 983;
const BASE_TOTAL_EVENTS = 983421;
const INITIAL_VOLUME_BARS = [42, 58, 51, 74, 63, 86, 68, 92, 71, 64, 79, 84];
const SCRUB_LABELS = ['14:15', '14:30', '14:45', '15:00'];

function mapBackendEventToIncident(ev: BackendSocEventRecord): SocIncident {
  const isResolved = ev.event_status === 'Reviewed';
  const ipMatch = ev.description.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/);
  const sourceIp = ipMatch ? ipMatch[0] : '10.0.14.22';
  const ts = ev.timestamp?.slice(11, 19) || new Date().toTimeString().slice(0, 8);
  return {
    id: `DB-${ev.event_id}`,
    dbEventId: ev.event_id,
    timestamp: ts,
    timeBucket: '09:50',
    severity: ev.severity,
    sourceIp,
    sourceCountry: 'SQLite SIEM',
    region: 'North America',
    team: 'Global SOC',
    target: 'CYBERFORTRESS-CORE',
    mitreId: 'T1078',
    mitreTactic: ev.event_type,
    nistControl: 'DE.CM-1',
    isoControl: 'A.12.4.1',
    event: `[${ev.event_type}] ${ev.description}`,
    attackVector: ev.event_type,
    threatScore:
      ev.severity === 'Critical'
        ? 95
        : ev.severity === 'High'
        ? 82
        : ev.severity === 'Medium'
        ? 60
        : 32,
    status: isResolved ? 'RESOLVED' : ev.event_status === 'Investigating' ? 'INVESTIGATING' : 'ACTIVE',
    resolutionAction: isResolved ? 'MARKED_RESOLVED' : undefined,
    packetPayload: `SQLITE_EVENT_ID: ${ev.event_id}\nTYPE: ${ev.event_type}\nSEVERITY: ${ev.severity}\nSTATUS: ${ev.event_status}\nTIMESTAMP: ${ev.timestamp}\nDETAILS: ${ev.description}`,
    lat: 39.04,
    lon: -77.48,
    targetLat: 50.11,
    targetLon: 8.68,
  };
}

const MAX_SIMULATED_INCIDENTS = 80;

function mergePersistedIncidents(
  prev: SocIncident[],
  incoming: SocIncident[]
): SocIncident[] {
  const incomingById = new Map<number, SocIncident>();
  for (const item of incoming) {
    if (item.dbEventId !== undefined) {
      incomingById.set(item.dbEventId, item);
    }
  }

  // Preserve simulated events; drop stale negative-ID local queue items so flushed ones don't duplicate
  const simulatedOnly = prev.filter((i) => i.dbEventId === undefined);
  const existingPositive = prev.filter(
    (i) => i.dbEventId !== undefined && i.dbEventId > 0
  );

  const mergedPersisted: SocIncident[] = [];
  const seenDbIds = new Set<number>();

  for (const item of incoming) {
    if (item.dbEventId !== undefined && !seenDbIds.has(item.dbEventId)) {
      seenDbIds.add(item.dbEventId);
      mergedPersisted.push(item);
    }
  }

  for (const item of existingPositive) {
    if (item.dbEventId !== undefined && !seenDbIds.has(item.dbEventId)) {
      seenDbIds.add(item.dbEventId);
      mergedPersisted.push(incomingById.get(item.dbEventId) ?? item);
    }
  }

  return [...mergedPersisted, ...simulatedOnly.slice(0, MAX_SIMULATED_INCIDENTS)];
}

function prependSimulatedIncidents(
  prev: SocIncident[],
  simulated: SocIncident[]
): SocIncident[] {
  const persisted = prev.filter((i) => i.dbEventId !== undefined);
  const existingSimulated = prev.filter((i) => i.dbEventId === undefined);
  const nextSimulated = [...simulated, ...existingSimulated].slice(
    0,
    MAX_SIMULATED_INCIDENTS
  );
  return [...persisted, ...nextSimulated];
}

export const SocDashboardView: React.FC<SocDashboardViewProps> = ({
  onUpdateStats,
}) => {
  const [incidents, setIncidents] = useState<SocIncident[]>(INITIAL_SOC_INCIDENTS);
  const [timelineBuckets, setTimelineBuckets] = useState<TimelineBucket[]>(INITIAL_TIMELINE_BUCKETS);
  const [filters, setFilters] = useState<SocFilters>({
    team: 'Global SOC',
    region: 'All Regions',
    timeRange: 'Last 24 Hours',
    framework: 'MITRE ATT&CK',
  });

  const [railTab, setRailTab] = useState<RailTab>('overview');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<SocIncident | null>(null);
  const [selectedBucket, setSelectedBucket] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | SocSeverity>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'ACTIVE' | 'RESOLVED'>('All');

  const [isLiveStream, setIsLiveStream] = useState(false);
  const [isAttackWave, setIsAttackWave] = useState(false);

  const [securityScore, setSecurityScore] = useState(BASE_SECURITY_SCORE);
  const [threatsBlocked, setThreatsBlocked] = useState(BASE_THREATS_BLOCKED);
  const [protectedDevices] = useState(BASE_PROTECTED_DEVICES);
  const [activeIncidentsDelta, setActiveIncidentsDelta] = useState(0);
  const [activeThreatSources, setActiveThreatSources] = useState(BASE_THREAT_SOURCES);
  const [totalEventsCount, setTotalEventsCount] = useState(BASE_TOTAL_EVENTS);
  const [volumeBars, setVolumeBars] = useState<number[]>(INITIAL_VOLUME_BARS);

  const [loadWindow, setLoadWindow] = useState('Last 24 Minutes');
  const [alertsRate, setAlertsRate] = useState(161.35);
  const [resolvedRate, setResolvedRate] = useState(96.15);
  const [scrubPos, setScrubPos] = useState(72);

  const syncBackendEvents = useCallback(async () => {
    const dbEvents = await fetchBackendSocEvents(100);
    if (dbEvents.length === 0) return;
    const mapped = dbEvents.map(mapBackendEventToIncident);
    setIncidents((prev) => mergePersistedIncidents(prev, mapped));
  }, []);

  // Hydrate persisted SIEM events from Flask + SQLite on mount and on cross-module telemetry events
  useEffect(() => {
    void syncBackendEvents();
    const handleTelemetryEvent = () => {
      void syncBackendEvents();
    };
    window.addEventListener(SOC_TELEMETRY_EVENT, handleTelemetryEvent);
    return () => {
      window.removeEventListener(SOC_TELEMETRY_EVENT, handleTelemetryEvent);
    };
  }, [syncBackendEvents]);

  // Live stream every 3s when ON (also polls SQLite for cross-module events)
  useEffect(() => {
    if (!isLiveStream) return;
    const timer = window.setInterval(() => {
      const nextEvent = generateTelemetryEvent(false);
      setIncidents((prev) => prependSimulatedIncidents(prev, [nextEvent]));
      setActiveIncidentsDelta((d) => d + 1);
      setActiveThreatSources((s) => s + Math.floor(Math.random() * 5) + 1);
      setTotalEventsCount((c) => c + Math.floor(Math.random() * 180) + 60);
      setVolumeBars((prev) => [...prev.slice(1), Math.floor(55 + Math.random() * 42)]);
      setTimelineBuckets((prev) =>
        prev.map((b, idx) =>
          idx === prev.length - 1 ? { ...b, attackCount: b.attackCount + 3 } : b
        )
      );
      void syncBackendEvents();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isLiveStream, syncBackendEvents]);

  const handleSimulateAttackWave = () => {
    setIsAttackWave(true);
    const waveEvents = [
      generateTelemetryEvent(true),
      generateTelemetryEvent(true),
      generateTelemetryEvent(true),
    ];
    setIncidents((prev) => prependSimulatedIncidents(prev, waveEvents));
    setSecurityScore((s) => Math.max(64, s - 14));
    setActiveIncidentsDelta((d) => d + 12);
    setActiveThreatSources((s) => s + 340);
    setTotalEventsCount((c) => c + 18420);
    setAlertsRate((r) => Number((r + 24.5).toFixed(2)));
    setVolumeBars((prev) => [...prev.slice(1), 118]);
    setTimelineBuckets((prev) =>
      prev.map((b, idx) =>
        idx === prev.length - 1 ? { ...b, attackCount: b.attackCount + 45, isSpike: true } : b
      )
    );

    // Persist simulated attack wave events to Flask + SQLite
    waveEvents.forEach((ev) => {
      void dispatchSocEvent({
        event_type: ev.attackVector,
        severity: ev.severity,
        description: `${ev.event} (SRC: ${ev.sourceIp} -> ${ev.target})`,
        event_status: 'Open',
      }).then((dbId) => {
        if (dbId !== null) {
          setIncidents((prev) =>
            prev.map((item) => (item.id === ev.id ? { ...item, dbEventId: dbId } : item))
          );
        }
      });
    });
  };

  const handleResetSoc = () => {
    setIncidents(INITIAL_SOC_INCIDENTS);
    setTimelineBuckets(INITIAL_TIMELINE_BUCKETS);
    setFilters({
      team: 'Global SOC',
      region: 'All Regions',
      timeRange: 'Last 24 Hours',
      framework: 'MITRE ATT&CK',
    });
    setRailTab('overview');
    setIsDrawerOpen(false);
    setSelectedIncident(null);
    setSelectedBucket(null);
    setSearchQuery('');
    setSeverityFilter('All');
    setIsLiveStream(false);
    setIsAttackWave(false);
    setSecurityScore(BASE_SECURITY_SCORE);
    setThreatsBlocked(BASE_THREATS_BLOCKED);
    setActiveIncidentsDelta(0);
    setActiveThreatSources(BASE_THREAT_SOURCES);
    setTotalEventsCount(BASE_TOTAL_EVENTS);
    setVolumeBars(INITIAL_VOLUME_BARS);
    setAlertsRate(161.35);
    setResolvedRate(96.15);
    setScrubPos(72);
    void syncBackendEvents();
  };

  const handleExecuteAction = (
    incidentId: string,
    action: 'BLOCKED_IP' | 'ISOLATED_HOST' | 'MARKED_RESOLVED'
  ) => {
    const targetInc = incidents.find((i) => i.id === incidentId);
    if (targetInc?.dbEventId) {
      void updateBackendSocEventStatus(targetInc.dbEventId, 'Reviewed');
    }

    setIncidents((prev) => {
      const updated = prev.map((inc) =>
        inc.id === incidentId
          ? { ...inc, status: 'RESOLVED' as const, resolutionAction: action }
          : inc
      );
      const remainingCritical = updated.filter(
        (i) => i.status !== 'RESOLVED' && i.severity === 'Critical'
      ).length;
      if (remainingCritical === 0) {
        setIsAttackWave(false);
      }
      return updated;
    });

    setThreatsBlocked((b) => b + 1);
    setActiveIncidentsDelta((d) => d - 1);
    setActiveThreatSources((s) => Math.max(120, s - 42));
    setSecurityScore((s) => Math.min(99, s + 4));
    setResolvedRate((r) => Number(Math.min(100, r + 1.25).toFixed(2)));
    setSelectedIncident((curr) =>
      curr && curr.id === incidentId
        ? { ...curr, status: 'RESOLVED', resolutionAction: action }
        : curr
    );

    onUpdateStats({
      blockedAttacks: threatsBlocked + 1,
      securityScore: Math.min(99, securityScore + 4),
    });
  };

  const openDrawerSection = (
    tab: RailTab,
    severity: 'All' | SocSeverity = 'All',
    status: 'All' | 'ACTIVE' | 'RESOLVED' = 'All'
  ) => {
    setRailTab(tab);
    setSeverityFilter(severity);
    setStatusFilter(status);
    setSelectedIncident(null);
    setIsDrawerOpen(true);
  };

  const handleRailSelect = (tab: RailTab) => {
    setRailTab(tab);
    if (tab === 'overview' || tab === 'map') {
      setIsDrawerOpen(false);
      setSelectedIncident(null);
      return;
    }
    if (tab === 'alerts') {
      setSeverityFilter('Critical');
      setStatusFilter('ACTIVE');
    } else {
      setSeverityFilter('All');
      setStatusFilter('All');
    }
    setSelectedIncident(null);
    setIsDrawerOpen(true);
  };

  const contextFilteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const matchTeam = filters.team === 'Global SOC' || inc.team === filters.team;
      const matchRegion =
        filters.region === 'All Regions' || inc.region === filters.region;
      const matchTime =
        filters.timeRange !== 'Last 1 Hour' ||
        ['09:30', '09:40', '09:50'].includes(inc.timeBucket);
      return matchTeam && matchRegion && matchTime;
    });
  }, [incidents, filters]);

  const siemIncidents = useMemo(() => {
    return contextFilteredIncidents.filter((inc) => {
      const matchBucket = !selectedBucket || inc.timeBucket === selectedBucket;
      const matchSev = severityFilter === 'All' || inc.severity === severityFilter;
      const matchStatus =
        statusFilter === 'All' ||
        (statusFilter === 'RESOLVED' ? inc.status === 'RESOLVED' : inc.status !== 'RESOLVED');
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        inc.sourceIp.toLowerCase().includes(q) ||
        inc.target.toLowerCase().includes(q) ||
        inc.mitreId.toLowerCase().includes(q) ||
        inc.event.toLowerCase().includes(q) ||
        inc.attackVector.toLowerCase().includes(q) ||
        inc.mitreTactic.toLowerCase().includes(q) ||
        inc.sourceCountry.toLowerCase().includes(q) ||
        inc.id.toLowerCase().includes(q);
      return matchBucket && matchSev && matchStatus && matchQuery;
    });
  }, [contextFilteredIncidents, selectedBucket, severityFilter, statusFilter, searchQuery]);

  const activeIncidentsCount = Math.max(0, BASE_ACTIVE_INCIDENTS + activeIncidentsDelta);

  // Dynamic scaling when Team, Region, Time Range, Threat Framework, or Search changes
  const isDefaultFilters =
    filters.team === 'Global SOC' &&
    filters.region === 'All Regions' &&
    filters.timeRange === 'Last 24 Hours' &&
    filters.framework === 'MITRE ATT&CK' &&
    searchQuery.trim() === '';

  const teamScale =
    filters.team === 'Global SOC'
      ? 1
      : filters.team === 'Blue Team Alpha'
      ? 0.62
      : 0.48;
  const regionScale =
    filters.region === 'All Regions'
      ? 1
      : filters.region === 'North America'
      ? 0.38
      : filters.region === 'Europe'
      ? 0.29
      : filters.region === 'Asia-Pacific'
      ? 0.24
      : 0.14;
  const timeScale =
    filters.timeRange === 'Last 1 Hour'
      ? 0.18
      : filters.timeRange === 'Last 24 Hours'
      ? 1
      : 3.4;
  const searchScale = searchQuery.trim()
    ? Math.max(0.08, siemIncidents.length / Math.max(1, incidents.length))
    : 1;
  const combinedScale = teamScale * regionScale * timeScale * searchScale;

  const displayedSecurityScore = isDefaultFilters
    ? securityScore
    : Math.min(99, Math.max(60, Math.round(securityScore + (1 - regionScale) * 2 - (timeScale > 1 ? 3 : 0))));
  const displayedThreatsBlocked = isDefaultFilters
    ? threatsBlocked
    : Math.max(12, Math.round(threatsBlocked * combinedScale));
  const displayedDevices = Math.max(
    180,
    Math.round(protectedDevices * teamScale * regionScale)
  );
  const displayedActiveIncidents = isDefaultFilters
    ? activeIncidentsCount
    : Math.max(siemIncidents.filter((i) => i.status !== 'RESOLVED').length, Math.round(activeIncidentsCount * combinedScale));

  const displayedThreatSources = isDefaultFilters
    ? activeThreatSources
    : Math.max(18, Math.round(activeThreatSources * combinedScale));
  const displayedTotalEvents = isDefaultFilters
    ? totalEventsCount
    : Math.max(420, Math.round(totalEventsCount * combinedScale));
  const displayedVolumeBars = useMemo(() => {
    const windowFactor = loadWindow === 'Last 1 Hour' ? 1.15 : 1;
    const scrubFactor = 0.85 + (scrubPos / 100) * 0.3;
    return volumeBars.map((v, idx) =>
      Math.max(14, Math.round(v * (0.4 + 0.6 * Math.min(1.5, combinedScale)) * windowFactor * (idx >= 8 ? scrubFactor : 1)))
    );
  }, [volumeBars, combinedScale, loadWindow, scrubPos]);

  // Live severity counters anchored to baseline (89 / 215 / 1203 / 532)
  const extraActiveCrit =
    incidents.filter(
      (i) => i.status !== 'RESOLVED' && (i.severity === 'Critical' || i.severity === 'High')
    ).length - 4;
  const resolvedDelta = incidents.filter((i) => i.status === 'RESOLVED').length - 3;

  const highRiskCount = Math.max(
    0,
    Math.round((89 + extraActiveCrit) * (isDefaultFilters ? 1 : combinedScale))
  );
  const mediumCount = Math.max(
    0,
    Math.round((215 + (isLiveStream ? 4 : 0)) * (isDefaultFilters ? 1 : combinedScale))
  );
  const lowCount = Math.max(
    0,
    Math.round((1203 + (isLiveStream ? 11 : 0)) * (isDefaultFilters ? 1 : combinedScale))
  );
  const resolvedCount = Math.max(
    0,
    Math.round((532 + resolvedDelta) * (isDefaultFilters ? 1 : combinedScale))
  );

  const criticalActiveCount = contextFilteredIncidents.filter(
    (i) => i.status !== 'RESOLVED' && i.severity === 'Critical'
  ).length;

  const drawerTitle =
    railTab === 'alerts'
      ? 'Critical Alerts Queue'
      : railTab === 'endpoints'
      ? 'Protected Endpoints & Host Telemetry'
      : railTab === 'rules'
      ? 'Active Firewall & Network Rules'
      : 'Live SIEM Event Stream';

  // Ring math for Load Sequence (responsive to loadWindow & scrubber)
  const effectiveAlertsRate = Number(
    (alertsRate * (loadWindow === 'Last 1 Hour' ? 1.12 : 1) * (0.9 + (scrubPos / 100) * 0.14)).toFixed(2)
  );
  const effectiveResolvedRate = Number(
    Math.min(100, resolvedRate * (0.96 + (scrubPos / 100) * 0.05)).toFixed(2)
  );
  const ringCircumference = 2 * Math.PI * 24;
  const alertsRingOffset = ringCircumference * (1 - Math.min(1, effectiveAlertsRate / 220));
  const resolvedRingOffset = ringCircumference * (1 - Math.min(1, effectiveResolvedRate / 100));

  return (
    <div
      className={`soc-enterprise-root w-full flex gap-[14px] transition-all duration-300 ${
        isAttackWave ? 'soc-alert-active' : ''
      }`}
    >
      {/* 1. LEFT VERTICAL ICON RAIL (width: 48px) */}
      <LeftIconRail
        activeTab={railTab}
        criticalCount={criticalActiveCount}
        onSelectTab={handleRailSelect}
      />

      {/* MAIN SOC WORKSPACE */}
      <div className="flex-1 min-w-0 flex flex-col gap-[14px]">
        {/* 2. TOP COMMAND & FILTER BAR (min-height: 48px) */}
        <header className="soc-card min-h-[48px] px-[16px] py-[10px] flex flex-wrap items-center justify-between gap-[10px] shrink-0">
          {/* Compact Dropdowns */}
          <div className="flex flex-wrap items-center gap-[10px]">
            <select
              aria-label="Team"
              value={filters.team}
              onChange={(e) => setFilters((f) => ({ ...f, team: e.target.value as SocTeam }))}
              className="cursor-pointer"
            >
              <option value="Global SOC">Team: Global SOC</option>
              <option value="Blue Team Alpha">Team: Blue Team Alpha</option>
              <option value="Incident Response">Team: Incident Response</option>
            </select>

            <select
              aria-label="Region"
              value={filters.region}
              onChange={(e) => setFilters((f) => ({ ...f, region: e.target.value as SocRegion }))}
              className="cursor-pointer"
            >
              <option value="All Regions">Region: All Regions</option>
              <option value="Asia-Pacific">Region: Asia-Pacific</option>
              <option value="North America">Region: North America</option>
              <option value="Europe">Region: Europe</option>
              <option value="Middle East">Region: Middle East</option>
            </select>

            <select
              aria-label="Time Range"
              value={filters.timeRange}
              onChange={(e) =>
                setFilters((f) => ({ ...f, timeRange: e.target.value as SocTimeRange }))
              }
              className="cursor-pointer"
            >
              <option value="Last 24 Hours">Time Range: Last 24 Hours</option>
              <option value="Last 1 Hour">Time Range: Last 1 Hour</option>
              <option value="Last 7 Days">Time Range: Last 7 Days</option>
            </select>

            <select
              aria-label="Threat Framework"
              value={filters.framework}
              onChange={(e) =>
                setFilters((f) => ({ ...f, framework: e.target.value as SocFramework }))
              }
              className="cursor-pointer"
            >
              <option value="MITRE ATT&CK">Threat: MITRE ATT&amp;CK</option>
              <option value="NIST CSF">Threat: NIST CSF</option>
              <option value="ISO 27001">Threat: ISO 27001</option>
            </select>
          </div>

          {/* Search + Simulate Attack + Live Stream + Reset + Notification Bell */}
          <div className="flex flex-wrap items-center gap-[10px] shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-[11px] top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setRailTab('siem');
                    setIsDrawerOpen(true);
                  }
                }}
                placeholder="Search by Name/IP..."
                className="soc-search-input"
              />
            </div>

            <button
              type="button"
              onClick={handleSimulateAttackWave}
              className="soc-pill-btn h-[36px] rounded-lg bg-[#ff2a5f]/15 hover:bg-[#ff2a5f]/25 text-[#ff2a5f] border border-[#ff2a5f]/40 text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              Simulate Attack
            </button>

            <button
              type="button"
              onClick={() => setIsLiveStream((prev) => !prev)}
              className={`soc-pill-btn h-[36px] rounded-lg text-[12px] font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                isLiveStream
                  ? 'bg-[#20d6a1]/15 text-[#20d6a1] border-[#20d6a1]/45'
                  : 'bg-[#05080f] text-slate-200 border-white/12 hover:border-white/25'
              }`}
              title="Toggle Live SIEM Telemetry Stream"
            >
              <Radio className={`w-3.5 h-3.5 shrink-0 ${isLiveStream ? 'animate-pulse' : ''}`} />
              {isLiveStream ? 'Stream ON' : 'Stream OFF'}
            </button>

            <button
              type="button"
              onClick={handleResetSoc}
              className="w-9 h-9 rounded-lg bg-[#05080f] hover:bg-white/5 border border-white/12 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Reset SOC"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setRailTab('alerts');
                setSeverityFilter('Critical');
                setIsDrawerOpen(true);
              }}
              className="relative w-9 h-9 rounded-lg bg-[#05080f] hover:bg-white/5 border border-white/12 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0 overflow-visible!"
              title="Open Critical Alerts"
            >
              <Bell className="w-4 h-4" />
              {criticalActiveCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff2a5f] text-[10px] font-bold text-white flex items-center justify-center shadow-md">
                  {criticalActiveCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* 3 & 4. BENTO GRID: CENTER HERO STAGE (9 cols) + RIGHT SIDEBAR (3 cols) */}
        <div className="flex-1 min-h-[760px] grid grid-cols-1 lg:grid-cols-12 gap-[14px]">
          {/* CENTER HERO STAGE (9 cols) */}
          <div className="lg:col-span-9 flex flex-col gap-[14px] min-h-0">
            {/* Top & Middle: 3D Dotted Cyan Earth Globe Canvas (min-height: 410px) */}
            <ThreatGlobe3D
              incidents={siemIncidents}
              timelineBuckets={timelineBuckets}
              selectedBucket={selectedBucket}
              onSelectBucket={setSelectedBucket}
              isAttackWave={isAttackWave}
              securityScore={displayedSecurityScore}
              framework={filters.framework}
              onSelectIncident={(inc) => {
                setSelectedIncident(inc);
                setIsDrawerOpen(true);
              }}
              onBlockIp={(incId) => handleExecuteAction(incId, 'BLOCKED_IP')}
              onOpenTimelineLogs={() => openDrawerSection('siem', 'All', 'All')}
            />

            {/* Bottom Row Under Globe (min-height: 210px): 2x2 KPI Grid (5 cols) + Load Sequence (7 cols) */}
            <div className="min-h-[210px] grid grid-cols-1 md:grid-cols-12 gap-[14px]">
              {/* Left 2x2 Clickable KPI Cards (5 cols) */}
              <div className="md:col-span-5 grid grid-cols-2 gap-[14px]">
                <button
                  type="button"
                  onClick={() => openDrawerSection('alerts', 'All', 'ACTIVE')}
                  title="Click to inspect active alerts impacting Security Score"
                  className="soc-card px-[18px] py-[16px] flex flex-col justify-between gap-2 text-left cursor-pointer hover:border-[#00e5ff]/40"
                >
                  <span className="text-[12.5px] font-medium text-[#94a3b8] truncate">
                    Security Score
                  </span>
                  <div className="flex items-baseline justify-between gap-2 w-full">
                    <span
                      className={`soc-kpi-value font-mono-tech tabular-nums ${
                        displayedSecurityScore >= 90 ? 'text-[#f8fafc]' : 'text-[#ff2a5f]'
                      }`}
                    >
                      {displayedSecurityScore}%
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#20d6a1]/15 text-[#20d6a1] text-[10.5px] font-mono-tech font-semibold shrink-0">
                      +2.1%
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openDrawerSection('siem', 'All', 'RESOLVED')}
                  title="Click to inspect blocked & mitigated threats"
                  className="soc-card px-[18px] py-[16px] flex flex-col justify-between gap-2 text-left cursor-pointer hover:border-[#00e5ff]/40"
                >
                  <span className="text-[12.5px] font-medium text-[#94a3b8] truncate">
                    Threats Blocked
                  </span>
                  <div className="flex items-baseline justify-between gap-2 w-full">
                    <span className="soc-kpi-value font-mono-tech text-[#f8fafc] tabular-nums">
                      {displayedThreatsBlocked.toLocaleString()}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#00e5ff]/15 text-[#00e5ff] text-[10.5px] font-mono-tech font-semibold shrink-0">
                      +12%
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openDrawerSection('endpoints', 'All', 'All')}
                  title="Click to inspect Protected Endpoints & Host Telemetry"
                  className="soc-card px-[18px] py-[16px] flex flex-col justify-between gap-2 text-left cursor-pointer hover:border-[#00e5ff]/40"
                >
                  <span className="text-[12.5px] font-medium text-[#94a3b8] truncate">
                    Protected Devices
                  </span>
                  <div className="flex items-baseline justify-between gap-2 w-full">
                    <span className="soc-kpi-value font-mono-tech text-[#f8fafc] tabular-nums">
                      {displayedDevices.toLocaleString()}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#20d6a1]/15 text-[#20d6a1] text-[10.5px] font-mono-tech font-semibold shrink-0">
                      +4%
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openDrawerSection('siem', 'All', 'ACTIVE')}
                  title="Click to inspect Active Incidents"
                  className="soc-card px-[18px] py-[16px] flex flex-col justify-between gap-2 text-left cursor-pointer hover:border-[#00e5ff]/40"
                >
                  <span className="text-[12.5px] font-medium text-[#94a3b8] truncate">
                    Active Incidents
                  </span>
                  <div className="flex items-baseline justify-between gap-2 w-full">
                    <span
                      className={`soc-kpi-value font-mono-tech tabular-nums ${
                        displayedActiveIncidents > BASE_ACTIVE_INCIDENTS
                          ? 'text-[#ff2a5f]'
                          : 'text-[#f8fafc]'
                      }`}
                    >
                      {displayedActiveIncidents}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#00e5ff]/15 text-[#00e5ff] text-[10.5px] font-mono-tech font-semibold shrink-0">
                      +2.2%
                    </span>
                  </div>
                </button>
              </div>

              {/* Right Wide Card: Load Sequence (7 cols) */}
              <div className="md:col-span-7 soc-card px-[20px] py-[16px] flex flex-col justify-between gap-3">
                {/* Header */}
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => openDrawerSection('siem', 'All', 'All')}
                    className="soc-card-title text-[#e2e8f0] hover:text-[#00e5ff] m-0! cursor-pointer transition-colors"
                    title="Click to open SIEM telemetry stream"
                  >
                    Load Sequence
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label="Load Sequence Window"
                      value={loadWindow}
                      onChange={(e) => setLoadWindow(e.target.value)}
                      className="soc-select-compact cursor-pointer"
                    >
                      <option value="Last 24 Minutes">Last 24 Minutes</option>
                      <option value="Last 1 Hour">Last 1 Hour</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setAlertsRate(161.35);
                        setResolvedRate(96.15);
                        setScrubPos(72);
                      }}
                      className="w-9 h-9 rounded-lg bg-[#05080f] hover:bg-white/5 border border-white/12 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
                      title="Refresh Sequence"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Two Prominent Clickable Circular Ring Metrics */}
                <div className="flex items-center justify-around gap-6 py-1">
                  <button
                    type="button"
                    onClick={() => openDrawerSection('siem', 'All', 'ACTIVE')}
                    className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer text-left"
                    title="Click to inspect active Alerts"
                  >
                    <svg viewBox="0 0 60 60" className="w-16 h-16 -rotate-90 shrink-0">
                      <circle
                        cx="30"
                        cy="30"
                        r="24"
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="4.5"
                      />
                      <circle
                        cx="30"
                        cy="30"
                        r="24"
                        fill="none"
                        stroke="#00e5ff"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={alertsRingOffset}
                      />
                    </svg>
                    <div>
                      <div className="text-[20px] font-bold font-mono-tech text-[#f8fafc] leading-none tabular-nums">
                        {effectiveAlertsRate.toFixed(2)}
                      </div>
                      <div className="text-[11.5px] text-[#94a3b8] mt-1.5">Alerts</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openDrawerSection('siem', 'All', 'RESOLVED')}
                    className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer text-left"
                    title="Click to inspect Resolved incidents"
                  >
                    <svg viewBox="0 0 60 60" className="w-16 h-16 -rotate-90 shrink-0">
                      <circle
                        cx="30"
                        cy="30"
                        r="24"
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="4.5"
                      />
                      <circle
                        cx="30"
                        cy="30"
                        r="24"
                        fill="none"
                        stroke="#14b8a6"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={resolvedRingOffset}
                      />
                    </svg>
                    <div>
                      <div className="text-[20px] font-bold font-mono-tech text-[#f8fafc] leading-none tabular-nums">
                        {effectiveResolvedRate.toFixed(2)}
                      </div>
                      <div className="text-[11.5px] text-[#94a3b8] mt-1.5">Resolved</div>
                    </div>
                  </button>
                </div>

                {/* Horizontal Scrubber / Pulse Timeline (14:15 to 15:00) */}
                <div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={scrubPos}
                    onChange={(e) => setScrubPos(Number(e.target.value))}
                    className="w-full accent-[#00e5ff] h-1.5 cursor-pointer"
                    aria-label="Load Sequence Scrubber"
                  />
                  <div className="flex justify-between text-[10.5px] font-mono-tech text-[#94a3b8] mt-1.5">
                    {SCRUB_LABELS.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR COLUMN (3 cols) */}
          <div className="lg:col-span-3 min-h-0">
            <RightTelemetryColumn
              activeThreatSources={displayedThreatSources}
              totalEventsCount={displayedTotalEvents}
              volumeBars={displayedVolumeBars}
              highRiskCount={highRiskCount}
              mediumCount={mediumCount}
              lowCount={lowCount}
              resolvedCount={resolvedCount}
              isAttackWave={isAttackWave}
              onOpenRadar={() => openDrawerSection('siem', 'All', 'ACTIVE')}
              onOpenVolume={() => openDrawerSection('siem', 'All', 'All')}
              onOpenSeverity={(sev, st) => openDrawerSection('siem', sev, st ?? 'All')}
            />
          </div>
        </div>
      </div>

      {/* Slide-Over SIEM & Tactical Incident Response Drawer */}
      <IncidentResponseDrawer
        isOpen={isDrawerOpen}
        activeTab={railTab}
        drawerTitle={drawerTitle}
        incidents={siemIncidents}
        selectedIncident={selectedIncident}
        framework={filters.framework}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        severityFilter={severityFilter}
        onSeverityChange={setSeverityFilter}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        onSelectIncident={setSelectedIncident}
        onClose={() => {
          setIsDrawerOpen(false);
          setRailTab('overview');
        }}
        onExecuteAction={handleExecuteAction}
      />
    </div>
  );
};
