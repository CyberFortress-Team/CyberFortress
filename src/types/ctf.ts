export type CtfDifficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type CtfCategory =
  | 'OSINT & Recon'
  | 'Web Exploitation'
  | 'Cryptography'
  | 'Network Forensics'
  | 'Auth & Sessions'
  | 'Linux & PrivEsc'
  | 'Digital Forensics'
  | 'Reverse Engineering'
  | 'API & Cloud'
  | 'Red vs Blue';

export type LabType = 'browser' | 'terminal' | 'crypto' | 'reverse';

export type Visualizer3DType = 'lock' | 'server' | 'cube';

export interface BrowserEndpoint {
  path: string;
  method: 'GET' | 'POST';
  status: number;
  title: string;
  bodyHtml: string;
  responseHeaders: Record<string, string>;
  note?: string;
}

export interface BrowserLabConfig {
  type: 'browser';
  initialUrl: string;
  appTitle: string;
  interactionMode: 'login' | 'search' | 'profile' | 'api' | 'inspector';
  htmlSource: string;
  requestHeaders: Record<string, string>;
  responseHeaders: Record<string, string>;
  cookies: { name: string; value: string; httpOnly?: boolean; note?: string }[];
  jwtPayload?: Record<string, string | number | boolean>;
  endpoints?: BrowserEndpoint[];
  /**
   * Optional rule for interactive form/query/cookie/header evaluation.
   * matchType determines what user action unlocks the simulated response containing the flag.
   */
  trigger?: {
    matchType: 'login_sqli' | 'login_creds' | 'search_xss' | 'url_idor' | 'cookie_tamper' | 'header_tamper' | 'jwt_tamper' | 'endpoint_visit';
    matchPattern: string; // case-insensitive substring or exact key=value
    successBanner: string;
    successBody: string;
    failureBody: string;
  };
}

export interface TerminalLabConfig {
  type: 'terminal';
  hostname: string;
  username: string;
  workingDir: string;
  files: Record<string, string>;
  /** Simulated outputs for commands like netstat, tcpdump, exiftool, sudo -l, dig, whois, id */
  commandOutputs?: Record<string, string>;
  packetsOrLogs?: {
    id: string;
    timestamp: string;
    source: string;
    dest: string;
    protocol: string;
    info: string;
    payload?: string;
  }[];
}

export interface CryptoLabConfig {
  type: 'crypto';
  cipherType: 'base64' | 'hex' | 'binary' | 'caesar' | 'xor' | 'rsa' | 'multi';
  ciphertext: string;
  parameters?: Record<string, string>;
  defaultTool: 'base64' | 'hex' | 'binary' | 'caesar' | 'xor' | 'rsa';
}

export interface ReverseLabConfig {
  type: 'reverse';
  language: 'C Pseudocode' | 'x86_64 Assembly';
  pseudocode: string;
  assembly: string;
  inputLabel: string;
  inputPlaceholder: string;
  /** Valid input string(s) that pass the check and output the flag */
  expectedInputs: string[];
  successOutput: string;
  failureOutput: string;
}

export type ChallengeLabConfig =
  | BrowserLabConfig
  | TerminalLabConfig
  | CryptoLabConfig
  | ReverseLabConfig;

export interface CtfChallengeData {
  id: string;
  stageId: number;
  indexInStage: number; // 1..10
  title: string;
  category: CtfCategory;
  difficulty: CtfDifficulty;
  points: number;
  durationSeconds: number; // e.g. 600, 900, 1200
  visualizer: Visualizer3DType;
  briefing: string;
  artifactName: string;
  artifactContent: string;
  hints: [string, string, string];
  // Correct flags are verified by the backend and are not shipped to the browser.
  explanation: string;
  lab: ChallengeLabConfig;
}

export interface CtfStageData {
  id: number;
  title: string;
  shortTitle: string;
  category: CtfCategory;
  difficulty: CtfDifficulty;
  description: string;
  teamAlignment: 'blue' | 'red' | 'hybrid';
  challenges: CtfChallengeData[];
}

export interface ChallengeTimerState {
  remaining: number;
  expired: boolean;
}

export interface CtfProgressState {
  solvedIds: string[];
  timers: Record<string, ChallengeTimerState>;
  revealedHints: Record<string, number>; // count 0..3
  totalScore: number;
}
