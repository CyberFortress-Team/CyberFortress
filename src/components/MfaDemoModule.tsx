import React, { useState, useEffect } from 'react';
import { dispatchSocEvent } from '../utils/socTelemetry';
import {
  ArrowLeft,
  Smartphone,
  ShieldCheck,
  ShieldX,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  Lock,
  BellRing,
  AlertOctagon
} from 'lucide-react';
import { UserStats } from '../types';

interface MfaDemoModuleProps {
  stats: UserStats;
  onUpdateStats: (newStats: Partial<UserStats>) => void;
  onBackToDashboard: () => void;
}

export const MfaDemoModule: React.FC<MfaDemoModuleProps> = ({
  stats,
  onUpdateStats,
  onBackToDashboard,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState<string>('analyst@cyberfortress.edu');
  const [password, setPassword] = useState<string>('CyberFortress#2026!');
  const [totpCode, setTotpCode] = useState<string>('849201');
  const [secondsLeft, setSecondsLeft] = useState<number>(30);
  const [enteredCode, setEnteredCode] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [authMethod, setAuthMethod] = useState<string>('RFC 6238 TOTP 6-Digit Token');
  const [xpAwarded, setXpAwarded] = useState<boolean>(false);

  // Rolling 30-second TOTP generator
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const nextCode = Math.floor(100000 + Math.random() * 900000).toString();
          setTotpCode(nextCode);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both username/email and password.');
      return;
    }
    setErrorMsg(null);
    setStep(2);
  };

  const completeVerification = (methodLabel: string) => {
    setAuthMethod(methodLabel);
    setErrorMsg(null);
    setStep(3);
    if (!xpAwarded) {
      setXpAwarded(true);
      onUpdateStats({ xp: stats.xp + 30 });
    }
    void dispatchSocEvent({
      event_type: 'MFA Verification Succeeded',
      severity: 'Low',
      description: `MFA Demo: ${email} authenticated via ${methodLabel}.`,
      event_status: 'Reviewed',
    });
  };

  const handleVerifyTotp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = enteredCode.replace(/\s+/g, '');
    if (cleaned === totpCode) {
      completeVerification('RFC 6238 TOTP Authenticator Code');
    } else {
      setErrorMsg(`Invalid verification code. Enter the active 6-digit token (${totpCode}) shown on the virtual device.`);
      void dispatchSocEvent({
        event_type: 'MFA Verification Failed',
        severity: 'High',
        description: `MFA Demo: Invalid TOTP token submitted for ${email}.`,
        event_status: 'Open',
      });
    }
  };

  const resetSandbox = () => {
    setStep(1);
    setEnteredCode('');
    setErrorMsg(null);
  };

  return (
    <div className="flex-1 p-4 md:p-6 space-y-5 max-w-[1500px] mx-auto select-none overflow-y-auto">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#091224] border border-[#162544] p-3.5 rounded-xl shadow-lg">
        <button
          onClick={onBackToDashboard}
          className="p-2 rounded-lg bg-[#0e1a32] hover:bg-[#132446] border border-[#192f54] text-slate-300 hover:text-[#19c7f3] transition-all flex items-center gap-1.5 text-xs font-mono-tech"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>BACK TO DASHBOARD</span>
        </button>

        <span className="text-[10px] font-mono-tech px-2.5 py-1 rounded bg-[#19c7f3]/15 text-[#19c7f3] border border-[#19c7f3]/30 uppercase font-semibold flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          ZERO-TRUST IDENTITY SANDBOX
        </span>
      </div>

      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#0c1833] via-[#091224] to-[#070d19] border border-[#19c7f3]/30 rounded-2xl p-6 shadow-xl">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#19c7f3]/15 border border-[#19c7f3]/40 flex items-center justify-center text-[#19c7f3] shrink-0">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold font-mono-tech text-white tracking-wider">
              MULTI-FACTOR AUTHENTICATION (MFA) DEMONSTRATION HUB
            </h1>
            <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-3xl">
              Compare single-factor password vulnerability against Multi-Factor Authentication. Complete the interactive 3-step login challenge using a live 30-second rolling TOTP token or mobile push approval.
            </p>
          </div>
        </div>
      </div>

      {/* Comparison Cards: Password-Only vs MFA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#091224] border border-[#ff6577]/35 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono-tech font-bold text-[#ff6577]">
            <ShieldX className="w-4 h-4" />
            SCENARIO A: PASSWORD-ONLY AUTHENTICATION (HIGH RISK)
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            If an adversary steals credentials via phishing or a third-party breach, single-factor login grants immediate full access to sensitive assets.
          </p>
          <div className="p-2.5 rounded-lg bg-[#060b14] border border-[#ff6577]/20 text-[11px] font-mono-tech text-[#ff6577]">
            Credential Stolen → Password Accepted → <strong>ACCOUNT COMPROMISED</strong>
          </div>
        </div>

        <div className="bg-[#091224] border border-[#20d6a1]/35 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono-tech font-bold text-[#20d6a1]">
            <ShieldCheck className="w-4 h-4" />
            SCENARIO B: PASSWORD + TOTP / PUSH MFA (PROTECTED)
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Even with a valid password, unauthorized login attempts are blocked because the attacker lacks possession of the registered secondary authenticator.
          </p>
          <div className="p-2.5 rounded-lg bg-[#060b14] border border-[#20d6a1]/20 text-[11px] font-mono-tech text-[#20d6a1]">
            Credential Stolen → 2FA Challenge Triggered → <strong>INTRUSION BLOCKED</strong>
          </div>
        </div>
      </div>

      {/* Interactive 3-Step MFA Sandbox */}
      <div className="bg-[#091224] border border-[#162544] rounded-2xl p-5 md:p-6 shadow-xl space-y-5">
        {/* Progress Pills */}
        <div className="grid grid-cols-3 gap-2.5 text-center font-mono-tech text-xs">
          <div className={`p-2.5 rounded-lg border ${step === 1 ? 'bg-[#19c7f3]/20 border-[#19c7f3] text-[#19c7f3] font-bold' : 'bg-[#0a2120] border-[#20d6a1]/40 text-[#20d6a1]'}`}>
            STEP 1: CREDENTIALS
          </div>
          <div className={`p-2.5 rounded-lg border ${step === 2 ? 'bg-[#19c7f3]/20 border-[#19c7f3] text-[#19c7f3] font-bold' : step > 2 ? 'bg-[#0a2120] border-[#20d6a1]/40 text-[#20d6a1]' : 'bg-[#060b14] border-[#152442] text-slate-500'}`}>
            STEP 2: 2FA VERIFICATION
          </div>
          <div className={`p-2.5 rounded-lg border ${step === 3 ? 'bg-[#20d6a1]/20 border-[#20d6a1] text-[#20d6a1] font-bold' : 'bg-[#060b14] border-[#152442] text-slate-500'}`}>
            STEP 3: SESSION VERIFIED
          </div>
        </div>

        {/* Step 1 Form */}
        {step === 1 && (
          <form onSubmit={handleStep1Submit} className="space-y-4 max-w-xl">
            <div className="text-xs font-mono-tech font-bold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#19c7f3]" />
              FACTOR 1: SOMETHING YOU KNOW (SIMULATED PORTAL LOGIN)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono-tech text-slate-400 block mb-1">OPERATOR EMAIL</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#060b14] border border-[#1b3158] rounded-lg text-xs font-mono-tech text-white outline-none focus:border-[#19c7f3]"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono-tech text-slate-400 block mb-1">PASSWORD</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#060b14] border border-[#1b3158] rounded-lg text-xs font-mono-tech text-white outline-none focus:border-[#19c7f3]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#19c7f3]/20 hover:bg-[#19c7f3]/30 border border-[#19c7f3]/50 text-[#19c7f3] font-mono-tech text-xs font-bold transition-all"
            >
              AUTHENTICATE PRIMARY CREDENTIALS →
            </button>
          </form>
        )}

        {/* Step 2 Challenge */}
        {step === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            {/* Virtual Authenticator Device */}
            <div className="lg:col-span-5 bg-[#060b14] border border-[#19c7f3]/40 rounded-xl p-5 text-center space-y-3">
              <div className="text-[10px] font-mono-tech text-slate-400 uppercase tracking-wider">
                VIRTUAL AUTHENTICATOR (CYBERFORTRESS TOTP)
              </div>
              <div className="text-3xl md:text-4xl font-bold font-mono-tech tracking-[0.25em] text-[#19c7f3]">
                {totpCode.slice(0, 3)} {totpCode.slice(3)}
              </div>
              <div className="w-full h-1.5 bg-[#0e182e] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#20d6a1] transition-all duration-1000"
                  style={{ width: `${(secondsLeft / 30) * 100}%` }}
                />
              </div>
              <div className="text-[11px] font-mono-tech text-slate-400">
                Rotates in <span className="text-[#20d6a1] font-bold">{secondsLeft}s</span> • HMAC-SHA1 Synchronized
              </div>
            </div>

            {/* Verification Input */}
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-mono-tech font-bold text-white">
                FACTOR 2: SOMETHING YOU HAVE — ENTER 6-DIGIT TOTP OR APPROVE PUSH
              </div>

              <form onSubmit={handleVerifyTotp} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  maxLength={7}
                  value={enteredCode}
                  onChange={(e) => setEnteredCode(e.target.value)}
                  placeholder="Enter 6-digit code..."
                  className="flex-1 px-4 py-2.5 bg-[#060b14] border border-[#1b3158] focus:border-[#19c7f3] rounded-xl text-sm font-mono-tech text-white tracking-widest outline-none"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#20d6a1]/20 hover:bg-[#20d6a1]/30 border border-[#20d6a1]/50 text-[#20d6a1] font-mono-tech text-xs font-bold transition-all"
                >
                  VERIFY TOTP
                </button>
                <button
                  type="button"
                  onClick={() => completeVerification('Out-of-Band Mobile Push Approval')}
                  className="px-4 py-2.5 rounded-xl bg-[#7c5cfc]/20 hover:bg-[#7c5cfc]/30 border border-[#7c5cfc]/50 text-[#c4b5fd] font-mono-tech text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  <span>APPROVE PUSH</span>
                </button>
              </form>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-[#ff6577]/15 border border-[#ff6577]/40 text-xs font-mono-tech text-[#ff6577] flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3 Verified Session */}
        {step === 3 && (
          <div className="p-5 rounded-xl bg-[#0a2120]/80 border border-[#20d6a1]/50 space-y-3">
            <div className="flex items-center gap-2 text-sm font-mono-tech font-bold text-[#20d6a1]">
              <CheckCircle2 className="w-5 h-5" />
              <span>MULTI-FACTOR AUTHENTICATION VERIFIED — ZERO-TRUST SESSION GRANTED (+30 XP)</span>
            </div>
            <p className="text-xs text-slate-200 font-mono-tech">
              Authenticated Identity: <strong>{email}</strong> • Second Factor: <strong>{authMethod}</strong> • Token: <code>cf_mfa_verified_2026</code>
            </p>
            <button
              onClick={resetSandbox}
              className="px-4 py-2 rounded-lg bg-[#091224] hover:bg-[#0e1c38] border border-[#1d3461] text-xs font-mono-tech text-slate-200 flex items-center gap-1.5 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#19c7f3]" />
              <span>REPLAY MFA CHALLENGE</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
