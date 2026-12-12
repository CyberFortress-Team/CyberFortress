import React, { useState } from 'react';
import { Mic, Plus, Send, Sparkles, X } from 'lucide-react';
import { SocFramework, SocIncident } from '../../types/soc';

interface AiAnalystBarProps {
  incidents: SocIncident[];
  securityScore: number;
  framework: SocFramework;
  isAttackWave: boolean;
  onFocusIncident?: (inc: SocIncident) => void;
}

const QUICK_CHIPS = [
  'Analyze top threat',
  'MITRE summary',
  'Containment steps',
];

export const AiAnalystBar: React.FC<AiAnalystBarProps> = ({
  incidents,
  securityScore,
  framework,
  isAttackWave,
  onFocusIncident,
}) => {
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState<string | null>(null);
  const [topTarget, setTopTarget] = useState<SocIncident | null>(null);

  const generateIntelligence = (promptText: string) => {
    const active = incidents.filter((i) => i.status !== 'RESOLVED');
    const sorted = [...active].sort((a, b) => b.threatScore - a.threatScore);
    const highest = sorted[0] ?? null;
    setTopTarget(highest);

    const lower = promptText.toLowerCase();

    if (lower.includes('mitre') || lower.includes('summary') || lower.includes('framework')) {
      const tactics = Array.from(new Set(active.map((i) => `${i.mitreId} (${i.mitreTactic})`)));
      const critCount = active.filter((i) => i.severity === 'Critical').length;
      setResponse(
        `[${framework}] ${active.length} active alerts (${critCount} Critical). Tactics: ${
          tactics.slice(0, 3).join(', ') || 'Perimeter nominal'
        }. Security Score: ${securityScore}%.`
      );
      return;
    }

    if (lower.includes('contain') || lower.includes('mitigate') || lower.includes('step')) {
      if (!highest) {
        setResponse(
          `[CONTAINMENT] All threats mitigated. Automated BGP Flowspec & EDR policies remain active.`
        );
        return;
      }
      setResponse(
        `[PLAYBOOK] Block ${highest.sourceIp} (${highest.sourceCountry}) at WAF and isolate ${
          highest.target.split(' ')[0]
        }. Resolving ${highest.id} restores Security Score.`
      );
      return;
    }

    if (!highest) {
      setResponse(
        `[AI ANALYST] Zero active threats detected. Posture nominal at ${securityScore}%.`
      );
      return;
    }

    setResponse(
      `[TOP THREAT ${highest.id}] ${highest.attackVector} from ${highest.sourceIp} (${highest.sourceCountry}) -> ${
        highest.target.split(' ')[0]
      } (Score ${highest.threatScore}/100, ${highest.mitreId}). ${
        isAttackWave ? 'Attack wave active — immediate block advised.' : ''
      }`
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    generateIntelligence(query.trim());
  };

  return (
    <div className="px-[18px] pb-[14px] pt-1.5 space-y-2 shrink-0">
      {/* Crisp Dismissible AI Threat Intelligence Report Card */}
      {response && (
        <div className="rounded-xl bg-[#0a0f1a]/95 border border-[#00e5ff]/30 px-[16px] py-[10px] text-[12px] text-slate-200 flex items-start justify-between gap-3 backdrop-blur-md shadow-xl">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <Sparkles className="w-4 h-4 text-[#00e5ff] shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#00e5ff] mb-0.5">
                AI Threat Intelligence Report
              </div>
              <p className="font-mono-tech text-[11.5px] text-slate-200 leading-relaxed break-words m-0">
                {response}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {topTarget && topTarget.status !== 'RESOLVED' && onFocusIncident && (
              <button
                type="button"
                onClick={() => onFocusIncident(topTarget)}
                className="px-3 py-1 rounded-lg bg-[#ff2a5f]/20 hover:bg-[#ff2a5f]/35 text-[#ff2a5f] border border-[#ff2a5f]/40 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Inspect {topTarget.id}
              </button>
            )}
            <button
              type="button"
              onClick={() => setResponse(null)}
              className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-white/5 cursor-pointer"
              aria-label="Close AI response"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sleek Dark Pill Bar */}
      <form
        onSubmit={handleSubmit}
        className="w-full h-[44px] rounded-full bg-[#0a0f1a]/95 border border-white/12 focus-within:border-[#00e5ff]/50 px-[14px] flex items-center justify-between gap-2.5 backdrop-blur-md shadow-lg"
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="px-[10px] py-[4px] rounded-full bg-white/5 border border-white/10 text-[11px] text-slate-300 flex items-center gap-1 shrink-0 whitespace-nowrap">
            <Plus className="w-3 h-3 text-[#00e5ff]" />
            My agent
          </span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask Threat Intelligence..."
            className="soc-ai-input min-w-0"
          />
        </div>

        {/* Quick-prompt chips */}
        <div className="hidden xl:flex items-center gap-1.5 shrink-0">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setQuery(chip);
                generateIntelligence(chip);
              }}
              className="px-[10px] py-[4px] rounded-full bg-white/5 hover:bg-[#00e5ff]/15 text-[11px] text-slate-300 hover:text-[#00e5ff] border border-white/8 transition-colors cursor-pointer whitespace-nowrap"
            >
              {chip}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-[11.5px] font-medium text-slate-400 pr-0.5 whitespace-nowrap">
            AI Security Analyst
          </span>
          <button
            type="button"
            onClick={() => generateIntelligence('Analyze top threat')}
            className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Voice / Quick Analyze"
          >
            <Mic className="w-3.5 h-3.5" />
          </button>
          <button
            type="submit"
            className="w-7 h-7 rounded-full bg-[#00e5ff]/20 hover:bg-[#00e5ff]/35 text-[#00e5ff] border border-[#00e5ff]/40 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Send Query"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};
