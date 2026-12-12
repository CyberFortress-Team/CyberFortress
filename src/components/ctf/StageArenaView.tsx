import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Check,
  Download,
  Flag,
  HelpCircle,
  Lock,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { CtfStageData, CtfChallengeData, ChallengeTimerState } from '../../types/ctf';
import { ThreatVisualizer3D } from './ThreatVisualizer3D';
import { TargetBrowserLab } from './TargetBrowserLab';
import { SimulatedTerminalLab } from './SimulatedTerminalLab';
import { CryptoWorkbenchLab } from './CryptoWorkbenchLab';
import { ReverseWorkbenchLab } from './ReverseWorkbenchLab';

interface StageArenaViewProps {
  stage: CtfStageData;
  solvedIds: string[];
  timers: Record<string, ChallengeTimerState>;
  revealedHints: Record<string, number>;
  onBackToStages: () => void;
  onTickTimer: (challenge: CtfChallengeData) => void;
  onRetryChallenge: (challenge: CtfChallengeData) => void;
  onRevealNextHint: (challengeId: string) => void;
  onSolveChallenge: (challenge: CtfChallengeData) => void;
  onIncorrectFlagAttempt?: (challenge: CtfChallengeData, submittedFlag: string) => void;
}

const formatTime = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const getCategoryBackdropClass = (category: string): string => {
  if (category === 'Red vs Blue') return 'ctf-backdrop-boss';
  if (category === 'Cryptography' || category === 'Reverse Engineering') {
    return 'ctf-backdrop-crypto';
  }
  if (
    category === 'Web Exploitation' ||
    category === 'Auth & Sessions' ||
    category === 'API & Cloud'
  ) {
    return 'ctf-backdrop-web';
  }
  return 'ctf-backdrop-recon';
};

export const StageArenaView: React.FC<StageArenaViewProps> = ({
  stage,
  solvedIds,
  timers,
  revealedHints,
  onBackToStages,
  onTickTimer,
  onRetryChallenge,
  onRevealNextHint,
  onSolveChallenge,
  onIncorrectFlagAttempt,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [flagInput, setFlagInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isHintOpen, setIsHintOpen] = useState(false);
  const [copiedArtifact, setCopiedArtifact] = useState(false);

  const challenge = stage.challenges[activeIndex];
  const isSolved = solvedIds.includes(challenge.id);
  const timerState = timers[challenge.id] || {
    remaining: challenge.durationSeconds,
    expired: false,
  };
  const isExpired = timerState.expired && !isSolved;
  const isUrgent = !isSolved && !isExpired && timerState.remaining > 0 && timerState.remaining < 60;
  const hintCount = revealedHints[challenge.id] || 0;

  // Reset input & feedback when switching challenges
  useEffect(() => {
    setFlagInput('');
    setFeedback(null);
    setIsHintOpen(false);
  }, [challenge.id]);

  // Live 1-second countdown timer for the active challenge only
  useEffect(() => {
    if (isSolved || isExpired) return;
    const interval = window.setInterval(() => {
      onTickTimer(challenge);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [challenge, isSolved, isExpired, onTickTimer]);

  const handleCopyArtifact = () => {
    navigator.clipboard.writeText(challenge.artifactContent);
    setCopiedArtifact(true);
    setTimeout(() => setCopiedArtifact(false), 1500);
  };

  const handleDownloadArtifact = () => {
    const blob = new Blob([challenge.artifactContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = challenge.artifactName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitFlag = (e: React.FormEvent) => {
    e.preventDefault();
    if (isExpired) return;

    const candidate = flagInput.trim();
    if (!candidate) {
      setFeedback({ ok: false, msg: 'Enter a flag in CYBER{...} format before submitting.' });
      return;
    }

    if (candidate.toLowerCase() === challenge.correctFlag.toLowerCase()) {
      setFeedback({
        ok: true,
        msg: isSolved
          ? 'Already solved! Flag verified.'
          : `Flag captured! +${challenge.points} pts awarded.`,
      });
      if (!isSolved) {
        onSolveChallenge(challenge);
        try {
          confetti({
            particleCount: 70,
            spread: 65,
            origin: { y: 0.75 },
          });
        } catch {
          // ignore confetti errors in headless envs
        }
      }
    } else {
      setFeedback({ ok: false, msg: 'Incorrect flag. Inspect the lab output and try again.' });
      onIncorrectFlagAttempt?.(challenge, candidate);
    }
  };

  const stageSolvedCount = stage.challenges.filter((c) => solvedIds.includes(c.id)).length;
  const backdropClass = getCategoryBackdropClass(challenge.category);

  return (
    <div className={`ctf-bg-layer ${backdropClass} border border-cyan-500/20 shadow-2xl`}>
      <div className="relative z-10 space-y-5">
        {/* Compact Header Bar + 1-10 Challenge Selector Strip */}
        <div
          className="ctf-glass-card rounded-2xl px-4 py-4 shadow-lg"
          style={{ overflow: 'visible' }}
        >
        {/* Row 1: Back, Title, Solved Counter, Live Countdown Timer */}
        <div
          className="flex flex-wrap items-center justify-between gap-3"
          style={{ padding: '0 12px' }}
        >
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <button
              onClick={onBackToStages}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-cyan-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Stages
            </button>
            <h2 className="truncate font-display text-base font-bold text-white sm:text-lg">
              {stage.title}
            </h2>
            <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono-tech text-xs font-semibold text-emerald-300">
              {stageSolvedCount} / {stage.challenges.length} Solved
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-1.5 font-mono-tech text-sm font-bold transition ${
                isSolved
                  ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                  : isExpired
                  ? 'border-rose-500/70 bg-rose-950/70 text-rose-300'
                  : isUrgent
                  ? 'animate-pulse border-rose-500 bg-rose-950/80 text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.4)]'
                  : 'border-cyan-500/40 bg-slate-950 text-cyan-300 shadow-[0_0_15px_rgba(25,199,243,0.18)]'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{isExpired ? '00:00 — EXPIRED' : formatTime(timerState.remaining)}</span>
            </div>

            {isExpired && (
              <button
                onClick={() => onRetryChallenge(challenge)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-500"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retry
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Challenge Selector Pills (1..10) + Previous / Next */}
        <div
          className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3.5"
          style={{ paddingLeft: '12px', paddingRight: '12px' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {stage.challenges.map((c, idx) => {
              const cSolved = solvedIds.includes(c.id);
              const cExpired = timers[c.id]?.expired && !cSolved;
              const isActive = idx === activeIndex;

              return (
                <button
                  key={c.id}
                  onClick={() => setActiveIndex(idx)}
                  title={`${c.indexInStage}. ${c.title}`}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border font-mono-tech text-xs font-bold transition ${
                    isActive
                      ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200 shadow-[0_0_14px_rgba(25,199,243,0.45)]'
                      : cSolved
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      : cExpired
                      ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                  }`}
                >
                  {cSolved ? '✓' : idx + 1}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              disabled={activeIndex === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </button>
            <button
              onClick={() => setActiveIndex((i) => Math.min(stage.challenges.length - 1, i + 1))}
              disabled={activeIndex === stage.challenges.length - 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Balanced 42% / 58% Two-Column Single-Challenge Workspace */}
      <div
        className="grid grid-cols-1 lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] lg:items-start"
        style={{ gap: '24px' }}
      >
        {/* LEFT CARD (42%): Mission Briefing & Compact 3D Threat Visualizer */}
        <div
          className="ctf-glass-card min-w-0 rounded-2xl shadow-xl"
          style={{ padding: '24px 28px' }}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-2"
            style={{ marginBottom: '14px' }}
          >
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono-tech text-[11px] font-semibold text-cyan-300">
              {challenge.category}
            </span>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 font-mono-tech text-[11px] text-violet-300">
                {challenge.difficulty}
              </span>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono-tech text-[11px] font-bold text-amber-300">
                {challenge.points} PTS
              </span>
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <h3
              className="font-display text-xl font-bold tracking-wide text-white"
              style={{ marginBottom: '14px' }}
            >
              #{challenge.indexInStage} — {challenge.title}
            </h3>
            <p
              className="text-slate-300"
              style={{ fontSize: '15px', lineHeight: 1.7, wordBreak: 'break-word' }}
            >
              {challenge.briefing}
            </p>
          </div>

          {/* Compact 3D Holographic Threat Visualizer (115px, margin 14px 0) */}
          <ThreatVisualizer3D
            type={challenge.visualizer}
            category={challenge.category}
            isSolved={isSolved}
          />

          {/* Artifact Bar */}
          <div
            className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5"
            style={{ marginBottom: '14px' }}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="truncate font-mono-tech text-[11px] font-semibold text-slate-400">
                Artifact: {challenge.artifactName}
              </span>
              <div className="flex shrink-0 gap-1.5">
                <button
                  onClick={handleCopyArtifact}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-cyan-400"
                >
                  {copiedArtifact ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedArtifact ? 'Copied' : 'Copy'}
                </button>
                <button
                  onClick={handleDownloadArtifact}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-cyan-400"
                >
                  <Download className="h-3 w-3" /> Download
                </button>
              </div>
            </div>
            <pre
              className="max-h-24 overflow-y-auto whitespace-pre-wrap font-mono-tech text-xs text-cyan-200"
              style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', lineHeight: 1.6 }}
            >
              {challenge.artifactContent}
            </pre>
          </div>

          {/* Progressive 3-Tier Hint Accordion */}
          <div className="rounded-xl border border-amber-500/25 bg-amber-950/15">
            <button
              onClick={() => setIsHintOpen(!isHintOpen)}
              className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold text-amber-300"
            >
              <span className="inline-flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4" /> Need a Hint? ({hintCount} / 3 revealed)
              </span>
              {isHintOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {isHintOpen && (
              <div className="space-y-2.5 border-t border-amber-500/20 p-3.5">
                {challenge.hints.slice(0, hintCount).map((h, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-amber-500/20 bg-slate-950/70 p-3 text-amber-100"
                    style={{ fontSize: '15px', lineHeight: 1.7 }}
                  >
                    <span className="font-bold text-amber-400">Hint {i + 1}: </span>
                    {h}
                  </div>
                ))}
                {hintCount < 3 && (
                  <button
                    onClick={() => onRevealNextHint(challenge.id)}
                    className="w-full rounded-lg border border-amber-500/40 bg-amber-500/10 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
                  >
                    Reveal Hint {hintCount + 1} of 3
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT CARD (58%): Interactive CTF Lab + Pinned Flag Submission Box */}
        <div
          className="ctf-glass-card min-w-0 flex flex-col rounded-2xl shadow-xl"
          style={{ padding: '24px 28px' }}
        >
          <div className="relative">
            {isExpired && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl bg-slate-950/85 p-6 text-center backdrop-blur-sm">
                <Lock className="mb-3 h-10 w-10 text-rose-400" />
                <h4 className="font-display text-xl font-bold text-rose-300">Time Expired</h4>
                <p className="mt-1 max-w-sm text-xs text-slate-300">
                  The countdown for this challenge reached 00:00. Click below to reset the timer and retry.
                </p>
                <button
                  onClick={() => onRetryChallenge(challenge)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
                >
                  <RotateCcw className="h-4 w-4" /> Retry Challenge
                </button>
              </div>
            )}

            {challenge.lab.type === 'browser' && (
              <TargetBrowserLab config={challenge.lab} disabled={isExpired} />
            )}
            {challenge.lab.type === 'terminal' && (
              <SimulatedTerminalLab config={challenge.lab} disabled={isExpired} />
            )}
            {challenge.lab.type === 'crypto' && (
              <CryptoWorkbenchLab config={challenge.lab} disabled={isExpired} />
            )}
            {challenge.lab.type === 'reverse' && (
              <ReverseWorkbenchLab config={challenge.lab} disabled={isExpired} />
            )}
          </div>

          {/* Pinned Flag Submission Box (Always Visible Inside Right Column) */}
          <div
            className="ctf-glass-card rounded-xl p-4 shadow-lg"
            style={{ marginTop: '16px' }}
          >
            <form onSubmit={handleSubmitFlag} className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="flex shrink-0 items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <Flag className="h-4 w-4" />
                Flag
              </div>
              <input
                type="text"
                value={flagInput}
                onChange={(e) => setFlagInput(e.target.value)}
                disabled={isExpired}
                placeholder={isSolved ? `Solved: ${challenge.correctFlag}` : 'CYBER{your_flag_here}'}
                className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono-tech text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isExpired}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2 text-xs font-bold text-white shadow-[0_0_18px_rgba(25,199,243,0.35)] transition hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isSolved ? 'Re-Verify' : 'Submit Flag'}
              </button>
            </form>

            {(feedback || isSolved) && (
              <div
                className={`mt-2.5 flex flex-col gap-1 rounded-xl border p-2.5 text-xs ${
                  feedback?.ok || isSolved
                    ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2 font-bold">
                  {feedback?.ok || isSolved ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                  <span>{feedback?.msg || `Challenge Solved! (+${challenge.points} pts)`}</span>
                </div>
                {(feedback?.ok || isSolved) && (
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    <strong className="text-emerald-300">Debrief:</strong> {challenge.explanation}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};
