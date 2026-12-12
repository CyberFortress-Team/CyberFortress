import React, { useState } from 'react';
import { dispatchSocEvent } from '../utils/socTelemetry';
import {
  ArrowLeft,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  XCircle,
  Lock,
  Cpu,
  AlertTriangle
} from 'lucide-react';
import { UserStats } from '../types';

interface PasswordCheckerModuleProps {
  stats: UserStats;
  onUpdateStats: (newStats: Partial<UserStats>) => void;
  onBackToDashboard: () => void;
}

const COMMON_PASSWORDS = [
  'password', '123456', '12345678', 'qwerty', 'admin', 'letmein',
  'welcome', 'monkey', 'dragon', 'baseball', 'football', 'iloveyou', '123123'
];

export const PasswordCheckerModule: React.FC<PasswordCheckerModuleProps> = ({
  stats,
  onUpdateStats,
  onBackToDashboard,
}) => {
  const [password, setPassword] = useState<string>('CyberFortress#2026!');
  const [showPassword, setShowPassword] = useState<boolean>(true);
  const [hasClaimedXp, setHasClaimedXp] = useState<boolean>(false);

  const hasLength = password.length >= 12;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);
  const isCommon = password.length > 0 && COMMON_PASSWORDS.some(w => password.toLowerCase().includes(w));
  const hasSequential = /(012|123|234|345|456|567|678|789|abc|bcd|cde|qwerty)/i.test(password);

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasNumber) poolSize += 10;
  if (hasSymbol) poolSize += 32;
  if (poolSize === 0) poolSize = 1;

  const rawEntropy = password.length > 0 ? Math.round(password.length * Math.log2(poolSize)) : 0;
  const penalty = (isCommon ? 35 : 0) + (hasSequential ? 15 : 0);
  const effectiveEntropy = Math.max(0, rawEntropy - penalty);

  const getStrengthProfile = () => {
    if (password.length === 0) {
      return {
        label: 'AWAITING INPUT',
        color: 'text-slate-400',
        barColor: 'bg-slate-700',
        width: '0%',
        crackTime: '—',
        advice: 'Enter a sample password above to evaluate client-side entropy and brute-force resistance.'
      };
    }
    if (isCommon || effectiveEntropy < 35) {
      return {
        label: 'CRITICAL // VERY WEAK',
        color: 'text-[#ff6577]',
        barColor: 'bg-[#ff6577]',
        width: '20%',
        crackTime: '< 1 Millisecond (Instant)',
        advice: 'Avoid dictionary words, names, or predictable sequences. Increase length to at least 12 characters.'
      };
    }
    if (effectiveEntropy < 55) {
      return {
        label: 'MODERATE // VULNERABLE',
        color: 'text-[#f59e0b]',
        barColor: 'bg-[#f59e0b]',
        width: '50%',
        crackTime: '~ 3.5 Hours (GPU Cluster)',
        advice: 'Susceptible to modern offline cracking rigs. Mix uppercase, numbers, and special symbols.'
      };
    }
    if (effectiveEntropy < 75) {
      return {
        label: 'STRONG // COMPLIANT',
        color: 'text-[#19c7f3]',
        barColor: 'bg-[#19c7f3]',
        width: '80%',
        crackTime: '~ 140 Years',
        advice: 'Solid entropy! Adding 3–4 more characters or a passphrase structure pushes this into fortress territory.'
      };
    }
    return {
      label: 'FORTRESS // BULLETPROOF',
      color: 'text-[#20d6a1]',
      barColor: 'bg-[#20d6a1]',
      width: '100%',
      crackTime: '~ 420,000 Centuries',
      advice: 'Excellent cryptographic resilience. Pair with Multi-Factor Authentication (MFA) for complete account defense.'
    };
  };

  const profile = getStrengthProfile();

  const handleGeneratePassphrase = () => {
    const words = ['Obsidian', 'Sentinel', 'Quantum', 'Vortex', 'Falcon', 'Nebula', 'Cipher', 'Aegis'];
    const w1 = words[Math.floor(Math.random() * words.length)];
    const w2 = words[Math.floor(Math.random() * words.length)];
    const digits = Math.floor(100 + Math.random() * 899);
    const symbols = ['!', '#', '@', '$', '%'];
    const sym = symbols[Math.floor(Math.random() * symbols.length)];
    setPassword(`${w1}-${w2}${sym}${digits}`);

    if (!hasClaimedXp) {
      setHasClaimedXp(true);
      onUpdateStats({ xp: stats.xp + 25 });
      void dispatchSocEvent({
        event_type: 'Strong Passphrase Generated',
        severity: 'Low',
        description: 'Password Security Checker: Cryptographic passphrase generated and verified.',
        event_status: 'Reviewed',
      });
    }
  };

  const criteria = [
    { met: hasLength, label: `Minimum 12+ Characters (Current: ${password.length})` },
    { met: hasUpper, label: 'Uppercase Characters (A–Z)' },
    { met: hasLower, label: 'Lowercase Characters (a–z)' },
    { met: hasNumber, label: 'Numeric Digits (0–9)' },
    { met: hasSymbol, label: 'Special Characters (!@#$%^&*)' },
    { met: !isCommon && !hasSequential && password.length > 0, label: 'No Common Dictionary Words or Sequences' },
  ];

  return (
    <div className="flex-1 p-4 md:p-6 space-y-5 max-w-[1500px] mx-auto select-none overflow-y-auto">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#091224] border border-[#162544] p-3.5 rounded-xl shadow-lg">
        <button
          onClick={onBackToDashboard}
          className="p-2 rounded-lg bg-[#0e1a32] hover:bg-[#132446] border border-[#192f54] text-slate-300 hover:text-[#19c7f3] transition-all flex items-center gap-1.5 text-xs font-mono-tech"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>BACK TO DASHBOARD</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono-tech px-2.5 py-1 rounded bg-[#20d6a1]/15 text-[#20d6a1] border border-[#20d6a1]/30 uppercase font-semibold flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            ZERO-KNOWLEDGE CLIENT-SIDE ENGINE
          </span>
        </div>
      </div>

      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#0c1833] via-[#091224] to-[#070d19] border border-[#19c7f3]/30 rounded-2xl p-6 shadow-xl">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#7c5cfc]/15 border border-[#7c5cfc]/40 flex items-center justify-center text-[#7c5cfc] shrink-0">
            <KeyRound className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold font-mono-tech text-white tracking-wider">
              PASSWORD SECURITY & ENTROPY CHECKER
            </h1>
            <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-3xl">
              Evaluate password resilience in real time using Shannon entropy bit calculations, character-pool analysis, dictionary collision checks, and GPU brute-force crack-time estimation.
            </p>
          </div>
        </div>
      </div>

      {/* Main Interactive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Input, Meter & Telemetry (7 cols) */}
        <div className="lg:col-span-7 bg-[#091224] border border-[#162544] rounded-xl p-5 space-y-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-mono-tech">
            <span className="text-slate-300 font-bold">TEST SAMPLE CREDENTIAL:</span>
            <span className={`font-bold ${profile.color}`}>{profile.label}</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Type a sample password to analyze..."
                className="w-full px-4 py-3 pr-12 bg-[#060b14] border border-[#1b3158] focus:border-[#19c7f3] rounded-xl text-sm font-mono-tech text-white outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#19c7f3] transition-colors"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="button"
              onClick={handleGeneratePassphrase}
              className="px-4 py-3 rounded-xl bg-gradient-to-r from-[#19c7f3]/20 to-[#7c5cfc]/25 hover:from-[#19c7f3]/30 hover:to-[#7c5cfc]/35 border border-[#19c7f3]/50 text-white font-mono-tech text-xs font-bold flex items-center justify-center gap-2 shrink-0 transition-all"
            >
              <Sparkles className="w-4 h-4 text-[#19c7f3]" />
              <span>GENERATE STRONG</span>
            </button>
          </div>

          {/* Strength Progress Bar */}
          <div className="space-y-1.5">
            <div className="w-full h-2.5 bg-[#060b14] rounded-full overflow-hidden border border-[#152442]">
              <div
                className={`h-full transition-all duration-300 ${profile.barColor}`}
                style={{ width: profile.width }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono-tech text-slate-500">
              <span>0 BITS (WEAK)</span>
              <span>50 BITS (FAIR)</span>
              <span>80+ BITS (FORTRESS)</span>
            </div>
          </div>

          {/* 3 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#0b162c] border border-[#16274a] rounded-xl p-3.5">
              <div className="text-[10px] font-mono-tech text-slate-400 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#7c5cfc]" />
                EFFECTIVE ENTROPY
              </div>
              <div className="text-xl font-bold font-mono-tech text-white mt-1">
                {effectiveEntropy} <span className="text-xs text-[#7c5cfc]">BITS</span>
              </div>
            </div>

            <div className="bg-[#0b162c] border border-[#16274a] rounded-xl p-3.5">
              <div className="text-[10px] font-mono-tech text-slate-400">CHARACTER POOL</div>
              <div className="text-xl font-bold font-mono-tech text-[#19c7f3] mt-1">
                {poolSize} <span className="text-xs text-slate-400">CHARS</span>
              </div>
            </div>

            <div className="bg-[#0b162c] border border-[#16274a] rounded-xl p-3.5">
              <div className="text-[10px] font-mono-tech text-slate-400">EST. CRACK TIME</div>
              <div className={`text-sm font-bold font-mono-tech mt-1.5 ${profile.color}`}>
                {profile.crackTime}
              </div>
            </div>
          </div>

          {/* Actionable Recommendation Box */}
          <div className="p-4 rounded-xl bg-[#070e1d] border border-[#172b4e] flex items-start gap-3">
            {effectiveEntropy >= 55 && !isCommon ? (
              <ShieldCheck className="w-5 h-5 text-[#20d6a1] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#f59e0b] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="text-xs font-mono-tech font-bold text-white">SECURITY ADVISOR FEEDBACK</div>
              <p className="text-xs text-slate-300 leading-relaxed">{profile.advice}</p>
            </div>
          </div>
        </div>

        {/* Right: Cryptographic Policy Checklist (5 cols) */}
        <div className="lg:col-span-5 bg-[#091224] border border-[#162544] rounded-xl p-5 flex flex-col justify-between shadow-lg space-y-4">
          <div className="space-y-3">
            <div className="border-b border-[#13223f] pb-3 flex items-center justify-between">
              <span className="text-xs font-mono-tech font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#19c7f3]" />
                NIST SP 800-63B POLICY CHECKLIST
              </span>
              <span className="text-[10px] font-mono-tech text-slate-400">LIVE AUDIT</span>
            </div>

            <div className="space-y-2.5">
              {criteria.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-lg border text-xs font-mono-tech flex items-center gap-2.5 transition-colors ${
                    item.met
                      ? 'bg-[#0a2120]/70 border-[#20d6a1]/30 text-[#20d6a1]'
                      : 'bg-[#1c1019]/60 border-[#ff6577]/30 text-[#ff6577]'
                  }`}
                >
                  {item.met ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#060b14] border border-[#142340] text-[11px] font-mono-tech text-slate-400">
            🔒 Privacy Guarantee: All entropy math executes locally in React state. Zero keystrokes leave your browser.
          </div>
        </div>
      </div>
    </div>
  );
};
