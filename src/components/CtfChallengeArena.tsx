import React, { useState, useEffect, useCallback } from 'react';
import { ArrowRight, CheckCircle2, Shield, Swords, Sparkles } from 'lucide-react';
import { UserStats } from '../types';
import { CtfChallengeData, CtfProgressState } from '../types/ctf';
import {
  CTF_STAGES,
  TOTAL_CTF_STAGES,
  TOTAL_CTF_CHALLENGES,
  TOTAL_CTF_POINTS,
} from '../data/ctfStages';
import { HeroBanner3D } from './ctf/HeroBanner3D';
import { StageArenaView } from './ctf/StageArenaView';
import { dispatchSocEvent } from '../utils/socTelemetry';

interface CtfChallengeArenaProps {
  stats: UserStats;
  onBackToDashboard: () => void;
  onUpdateStats: (newStats: Partial<UserStats>) => void;
}

const STORAGE_KEY = 'cyberfortress_ctf_progress_v1';

const getInitialProgress = (): CtfProgressState => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        solvedIds: Array.isArray(parsed.solvedIds) ? parsed.solvedIds : [],
        timers: parsed.timers || {},
        revealedHints: parsed.revealedHints || {},
        totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { solvedIds: [], timers: {}, revealedHints: {}, totalScore: 0 };
};

const difficultyBadgeColor = (diff: string) => {
  switch (diff) {
    case 'Beginner':
      return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
    case 'Intermediate':
      return 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300';
    case 'Advanced':
      return 'border-amber-500/40 bg-amber-500/10 text-amber-300';
    default:
      return 'border-rose-500/40 bg-rose-500/10 text-rose-300';
  }
};

export const CtfChallengeArena: React.FC<CtfChallengeArenaProps> = ({
  stats,
  onBackToDashboard,
  onUpdateStats,
}) => {
  const [progress, setProgress] = useState<CtfProgressState>(getInitialProgress);
  const [activeStageId, setActiveStageId] = useState<number | null>(null);

  // Hydrate CTF progress from Flask + SQLite backend on mount (localStorage fallback)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/ctf/arena/progress');
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !Array.isArray(data.solved_ids)) return;
        setProgress((prev) => {
          const mergedIds = Array.from(new Set([...prev.solvedIds, ...data.solved_ids]));
          const mergedScore = Math.max(
            prev.totalScore,
            typeof data.total_score === 'number' ? data.total_score : 0
          );
          return {
            ...prev,
            solvedIds: mergedIds,
            totalScore: mergedScore,
          };
        });
      } catch {
        // Offline fallback: keep localStorage progress
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist CTF progress to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  const handleTickTimer = useCallback((challenge: CtfChallengeData) => {
    setProgress((prev) => {
      if (prev.solvedIds.includes(challenge.id)) return prev;
      const current = prev.timers[challenge.id] || {
        remaining: challenge.durationSeconds,
        expired: false,
      };
      if (current.expired || current.remaining <= 0) return prev;
      const nextRemaining = current.remaining - 1;
      return {
        ...prev,
        timers: {
          ...prev.timers,
          [challenge.id]: {
            remaining: nextRemaining,
            expired: nextRemaining <= 0,
          },
        },
      };
    });
  }, []);

  const handleRetryChallenge = useCallback((challenge: CtfChallengeData) => {
    setProgress((prev) => ({
      ...prev,
      timers: {
        ...prev.timers,
        [challenge.id]: {
          remaining: challenge.durationSeconds,
          expired: false,
        },
      },
    }));
  }, []);

  const handleRevealNextHint = useCallback(
    (challengeId: string) => {
      const current = progress.revealedHints[challengeId] || 0;
      if (current >= 3) return;

      const stage = CTF_STAGES.find((s) => s.challenges.some((c) => c.id === challengeId));
      const challenge = stage?.challenges.find((c) => c.id === challengeId);

      setProgress((prev) => {
        const prevCount = prev.revealedHints[challengeId] || 0;
        if (prevCount >= 3) return prev;
        return {
          ...prev,
          revealedHints: {
            ...prev.revealedHints,
            [challengeId]: prevCount + 1,
          },
        };
      });

      void dispatchSocEvent({
        event_type: 'CTF Hint Revealed',
        severity: 'Low',
        description: challenge
          ? `Stage ${challenge.stageId} CTF hint #${current + 1} revealed for "${challenge.title}" (${challenge.id}).`
          : `CTF hint #${current + 1} revealed for challenge ${challengeId}.`,
        event_status: 'Open',
      });
    },
    [progress.revealedHints]
  );

  const handleSolveChallenge = useCallback(
    async (challenge: CtfChallengeData, submittedFlag: string): Promise<boolean> => {
      try {
        const res = await fetch('/api/ctf/arena/solve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            challenge_id: challenge.id,
            flag: submittedFlag,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.correct) {
          return false;
        }

        if (!data.already_solved) {
          setProgress((prev) => {
            if (prev.solvedIds.includes(challenge.id)) return prev;
            return {
              ...prev,
              solvedIds: [...prev.solvedIds, challenge.id],
              totalScore:
                typeof data.total_score === 'number'
                  ? data.total_score
                  : prev.totalScore + challenge.points,
            };
          });
          onUpdateStats({
            xp: stats.xp + challenge.points,
            eventsAnalyzed: stats.eventsAnalyzed + 1,
            securityScore: Math.min(100, stats.securityScore + 1),
          });
        }
        return true;
      } catch {
        return false;
      }
    },
    [onUpdateStats, stats.eventsAnalyzed, stats.securityScore, stats.xp]
  );

  const handleResetCtfProgress = () => {
    if (window.confirm('Reset all CTF Arena solved challenges, scores, and timers?')) {
      const empty: CtfProgressState = {
        solvedIds: [],
        timers: {},
        revealedHints: {},
        totalScore: 0,
      };
      setProgress(empty);
      localStorage.removeItem(STORAGE_KEY);
      setActiveStageId(null);
      void fetch('/api/ctf/arena/progress', { method: 'DELETE' }).catch(() => {
        // ignore if offline
      });
    }
  };

  const activeStage = CTF_STAGES.find((s) => s.id === activeStageId) || null;

  return (
    <div
      className="ctf-arena-shell mx-auto w-full overflow-x-hidden space-y-6"
      style={{ maxWidth: '1440px', margin: '0 auto', padding: '24px 32px', boxSizing: 'border-box' }}
    >
      {activeStage ? (
        <StageArenaView
          stage={activeStage}
          solvedIds={progress.solvedIds}
          timers={progress.timers}
          revealedHints={progress.revealedHints}
          onBackToStages={() => setActiveStageId(null)}
          onTickTimer={handleTickTimer}
          onRetryChallenge={handleRetryChallenge}
          onRevealNextHint={handleRevealNextHint}
          onSolveChallenge={handleSolveChallenge}
        />
      ) : (
        <>
          <HeroBanner3D
            totalStages={TOTAL_CTF_STAGES}
            totalChallenges={TOTAL_CTF_CHALLENGES}
            totalPoints={TOTAL_CTF_POINTS}
            userScore={progress.totalScore}
            solvedCount={progress.solvedIds.length}
            onBackToDashboard={onBackToDashboard}
            onResetCtfProgress={handleResetCtfProgress}
          />

          {/* 10-Stage Progression Grid */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <h2 className="font-display text-xl font-bold tracking-wide text-white">
                Choose a Stage
              </h2>
              <span className="font-mono-tech text-xs text-slate-400">
                Select a stage to view its challenges
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {CTF_STAGES.map((stage) => {
                const solvedInStage = stage.challenges.filter((c) =>
                  progress.solvedIds.includes(c.id)
                ).length;
                const totalInStage = stage.challenges.length;
                const pct = Math.round((solvedInStage / totalInStage) * 100);
                const isStageComplete = solvedInStage === totalInStage;

                return (
                  <div
                    key={stage.id}
                    className={`cyber-card flex flex-col justify-between rounded-2xl ${
                      isStageComplete ? 'border-emerald-500/40' : ''
                    }`}
                    style={{ padding: '24px 28px' }}
                  >
                    <div>
                      {/* Top row: Stage # + Difficulty */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-bold text-cyan-400">
                          {stage.teamAlignment === 'blue' ? (
                            <Shield className="h-3.5 w-3.5 text-cyan-400" />
                          ) : stage.teamAlignment === 'red' ? (
                            <Swords className="h-3.5 w-3.5 text-rose-400" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                          )}
                          STAGE {String(stage.id).padStart(2, '0')}
                        </span>

                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold ${difficultyBadgeColor(
                            stage.difficulty
                          )}`}
                        >
                          {stage.difficulty}
                        </span>
                      </div>

                      {/* Title & Category */}
                      <h3 className="mt-2.5 font-display text-lg font-bold text-white">
                        {stage.shortTitle}
                      </h3>
                      <span className="mt-1 inline-block rounded bg-slate-800/90 px-2 py-0.5 font-mono-tech text-[11px] text-slate-300">
                        {stage.category}
                      </span>

                      <p
                        className="mt-3 text-slate-300"
                        style={{ fontSize: '15px', lineHeight: 1.7 }}
                      >
                        {stage.description}
                      </p>
                    </div>

                    {/* Progress Bar & Launch Button */}
                    <div className="mt-5 space-y-3">
                      <div>
                        <div className="mb-1 flex items-center justify-between font-mono-tech text-xs">
                          <span className="text-slate-400">Stage Progress</span>
                          <span
                            className={
                              isStageComplete ? 'font-bold text-emerald-400' : 'text-cyan-300'
                            }
                          >
                            {solvedInStage} / {totalInStage} Solved
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isStageComplete
                                ? 'bg-emerald-400 shadow-[0_0_10px_#20d6a1]'
                                : 'bg-gradient-to-r from-cyan-400 to-violet-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <button
                        onClick={() => setActiveStageId(stage.id)}
                        className={`group flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all duration-300 hover:-translate-y-0.5 ${
                          isStageComplete
                            ? 'border-emerald-400/30 bg-emerald-400/[0.07] text-emerald-200 hover:border-emerald-300/60 hover:bg-emerald-400/[0.12] hover:shadow-[0_12px_30px_rgba(16,185,129,0.16)]'
                            : 'border-cyan-400/25 bg-slate-950/55 text-slate-100 hover:border-cyan-300/60 hover:bg-cyan-400/[0.08] hover:shadow-[0_12px_30px_rgba(34,211,238,0.16)]'
                        }`}
                      >
                        <span>
                          <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                            {isStageComplete ? 'Completed' : 'Ready'}
                          </span>
                          <span className="mt-0.5 block text-sm font-bold tracking-wide">
                            {isStageComplete ? 'Review Stage' : 'Enter Stage'}
                          </span>
                        </span>
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 group-hover:translate-x-0.5 ${
                            isStageComplete
                              ? 'border-emerald-300/40 bg-emerald-400/15 text-emerald-200'
                              : 'border-cyan-300/35 bg-cyan-400/10 text-cyan-200 group-hover:bg-cyan-400/20'
                          }`}
                        >
                          {isStageComplete ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <ArrowRight className="h-4 w-4" />
                          )}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
