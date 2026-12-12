export type SocTeam = 'Global SOC' | 'Blue Team Alpha' | 'Incident Response';
export type SocRegion = 'All Regions' | 'Asia-Pacific' | 'North America' | 'Europe' | 'Middle East';
export type SocTimeRange = 'Last 1 Hour' | 'Last 24 Hours' | 'Last 7 Days';
export type SocFramework = 'MITRE ATT&CK' | 'NIST CSF' | 'ISO 27001';

export type SocSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type SocIncidentStatus = 'ACTIVE' | 'INVESTIGATING' | 'RESOLVED';

export interface SocFilters {
  team: SocTeam;
  region: SocRegion;
  timeRange: SocTimeRange;
  framework: SocFramework;
}

export interface SocIncident {
  id: string;
  dbEventId?: number;
  timestamp: string;
  timeBucket: string; // matches timeline bar label e.g. "09:10"
  severity: SocSeverity;
  sourceIp: string;
  sourceCountry: string;
  region: Exclude<SocRegion, 'All Regions'>;
  team: SocTeam;
  target: string;
  mitreId: string;
  mitreTactic: string;
  nistControl: string;
  isoControl: string;
  event: string;
  attackVector: string;
  threatScore: number;
  status: SocIncidentStatus;
  resolutionAction?: 'BLOCKED_IP' | 'ISOLATED_HOST' | 'MARKED_RESOLVED';
  packetPayload: string;
  lat: number;
  lon: number;
  targetLat: number;
  targetLon: number;
}

export interface TimelineBucket {
  id: string;
  label: string;
  attackCount: number;
  telemetryBaseline: number;
  isSpike?: boolean;
}

export interface EnterpriseTargetNode {
  id: string;
  name: string;
  region: Exclude<SocRegion, 'All Regions'>;
  lat: number;
  lon: number;
}
