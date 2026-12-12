import React, { useState, useEffect } from 'react';
import { Cpu, Code, Play } from 'lucide-react';
import { ReverseLabConfig } from '../../types/ctf';

interface ReverseWorkbenchLabProps {
  config: ReverseLabConfig;
  disabled?: boolean;
}

export const ReverseWorkbenchLab: React.FC<ReverseWorkbenchLabProps> = ({
  config,
  disabled = false,
}) => {
  const [viewMode, setViewMode] = useState<'pseudocode' | 'assembly'>(
    config.language === 'x86_64 Assembly' ? 'assembly' : 'pseudocode'
  );
  const [testInput, setTestInput] = useState('');
  const [execLog, setExecLog] = useState<string>('');

  useEffect(() => {
    setViewMode(config.language === 'x86_64 Assembly' ? 'assembly' : 'pseudocode');
    setTestInput('');
    setExecLog('');
  }, [config]);

  const handleTestInput = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    const trimmed = testInput.trim();
    const matched = config.expectedInputs.some(
      (exp) => exp.toLowerCase() === trimmed.toLowerCase()
    );
    setExecLog(matched ? config.successOutput : config.failureOutput);
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-rose-500/30 bg-[#090c1a] shadow-2xl">
      {/* Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90"
        style={{ padding: '14px 22px' }}
      >
        <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
          <Cpu className="h-4 w-4" />
          Decompiler &amp; Keygen Workbench
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setViewMode('pseudocode')}
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold transition ${
              viewMode === 'pseudocode'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code className="h-3 w-3" /> C Pseudocode
          </button>
          <button
            onClick={() => setViewMode('assembly')}
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold transition ${
              viewMode === 'assembly'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            x86_64 Disasm
          </button>
        </div>
      </div>

      {/* Code Viewer */}
      <div
        className="overflow-y-auto space-y-4"
        style={{
          height: '295px',
          padding: '16px 22px',
          fontSize: '15px',
          lineHeight: 1.7,
          wordBreak: 'break-word',
          overflowWrap: 'anywhere',
        }}
      >
        <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3.5 font-mono-tech text-xs leading-relaxed text-amber-200">
          {viewMode === 'pseudocode' ? config.pseudocode : config.assembly}
        </pre>

        {/* Interactive Keygen Tester */}
        <form
          onSubmit={handleTestInput}
          className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5"
        >
          <label className="block text-xs font-semibold text-slate-300">
            {config.inputLabel} (Keygen / Serial Tester)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder={config.inputPlaceholder}
              disabled={disabled}
              className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono-tech text-xs text-white focus:border-rose-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={disabled}
              className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" /> Execute
            </button>
          </div>
          {execLog && (
            <pre
              className={`rounded-md border p-2.5 font-mono-tech text-xs ${
                execLog.startsWith('[+]')
                  ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-950/40 text-rose-300'
              }`}
            >
              {execLog}
            </pre>
          )}
        </form>
      </div>
    </div>
  );
};
