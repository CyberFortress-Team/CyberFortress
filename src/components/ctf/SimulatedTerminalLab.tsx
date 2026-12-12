import React, { useState, useEffect, useRef } from 'react';
import { Terminal as TerminalIcon, Activity, Trash2 } from 'lucide-react';
import { TerminalLabConfig } from '../../types/ctf';

interface SimulatedTerminalLabProps {
  config: TerminalLabConfig;
  disabled?: boolean;
}

export const SimulatedTerminalLab: React.FC<SimulatedTerminalLabProps> = ({
  config,
  disabled = false,
}) => {
  const [activeTab, setActiveTab] = useState<'terminal' | 'packets'>('terminal');
  const [history, setHistory] = useState<{ cmd?: string; out: string }[]>([]);
  const [cmdInput, setCmdInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHistory([
      {
        out: `Connected to ${config.hostname} (${config.workingDir}). Type 'help' for available commands or 'ls' to list files.`,
      },
    ]);
    setCmdInput('');
    setActiveTab('terminal');
  }, [config]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);
    let output = '';

    const resolveFile = (target?: string): string | undefined => {
      if (!target) return undefined;
      if (config.files[target] !== undefined) return target;
      const base = target.split('/').pop() || target;
      return config.files[base] !== undefined ? base : undefined;
    };

    if (cmd === 'clear') {
      setHistory([]);
      return;
    } else if (cmd === 'help') {
      output = [
        'Available Commands:',
        '  ls [-la]              List files in workspace',
        '  cat <file>            Display file contents',
        '  grep <pattern> <file> Search for pattern in file',
        '  strings <file>        Extract printable strings',
        '  base64 -d <str>       Decode Base64 string',
        '  exiftool <file>       Inspect image/file metadata',
        '  netstat / tcpdump     Inspect network sockets / traffic',
        '  sudo -l / id / find   Audit Linux privileges & files',
        '  dig / whois           DNS & WHOIS lookup',
        '  clear                 Clear terminal output',
      ].join('\n');
    } else if (cmd === 'ls') {
      output = Object.keys(config.files).join('   ') || '(empty directory)';
    } else if (cmd === 'whoami') {
      output = config.username;
    } else if (cmd === 'pwd') {
      output = config.workingDir;
    } else if (cmd === 'id') {
      output = config.commandOutputs?.id || `uid=1000(${config.username}) gid=1000(${config.username})`;
    } else if (cmd === 'cat' || cmd === 'head' || cmd === 'tail') {
      const resolved = resolveFile(args[0]);
      if (!args[0]) {
        output = `Usage: ${cmd} <filename>`;
      } else if (resolved) {
        output = config.files[resolved];
      } else {
        output = `${cmd}: ${args[0]}: No such file in ${config.workingDir}`;
      }
    } else if (cmd === 'strings') {
      const resolved = resolveFile(args[0]);
      if (!args[0]) output = 'Usage: strings <filename>';
      else if (resolved) {
        output = config.files[resolved].replace(/[^\x20-\x7E\n]/g, '');
      } else {
        output = `strings: '${args[0]}': No such file`;
      }
    } else if (cmd === 'grep') {
      if (args.length < 2) {
        output = 'Usage: grep <pattern> <filename>';
      } else {
        const pattern = args[0].replace(/['"]/g, '');
        const resolved = resolveFile(args[1]);
        if (!resolved) {
          output = `grep: ${args[1]}: No such file`;
        } else {
          const matches = config.files[resolved]
            .split('\n')
            .filter((line) => line.toLowerCase().includes(pattern.toLowerCase()));
          output = matches.length > 0 ? matches.join('\n') : '(no matches)';
        }
      }
    } else if (cmd === 'base64') {
      const payload = args.find((a) => a !== '-d' && a !== '--decode');
      if (!payload) {
        output = 'Usage: base64 -d <encoded_string>';
      } else {
        const resolved = resolveFile(payload);
        const rawB64 = resolved ? config.files[resolved].trim() : payload;
        try {
          output = atob(rawB64);
        } catch {
          output = 'base64: invalid input';
        }
      }
    } else if (cmd === 'exiftool') {
      const resolved = resolveFile(args[0]);
      if (config.commandOutputs?.exiftool) {
        output = config.commandOutputs.exiftool;
      } else if (resolved) {
        output = config.files[resolved];
      } else {
        output = 'ExifTool: specify a valid artifact file.';
      }
    } else if (cmd === 'sudo') {
      output =
        config.commandOutputs?.['sudo -l'] ||
        config.commandOutputs?.sudo ||
        `User ${config.username} is not in the sudoers file.`;
    } else if (config.commandOutputs?.[cmd]) {
      output = config.commandOutputs[cmd];
    } else {
      output = `bash: ${cmd}: command not found. Type 'help' for supported tools.`;
    }

    setHistory((prev) => [...prev, { cmd: trimmed, out: output }]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || !cmdInput.trim()) return;
    runCommand(cmdInput);
    setCmdInput('');
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-cyan-500/30 bg-[#050914] shadow-2xl">
      {/* Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90"
        style={{ padding: '14px 22px' }}
      >
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('terminal')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              activeTab === 'terminal'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TerminalIcon className="h-3.5 w-3.5" />
            Bash Terminal ({config.username}@{config.hostname})
          </button>

          {config.packetsOrLogs && config.packetsOrLogs.length > 0 && (
            <button
              onClick={() => setActiveTab('packets')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                activeTab === 'packets'
                  ? 'bg-violet-500/20 text-violet-300 border border-violet-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Packet / Log Inspector ({config.packetsOrLogs.length})
            </button>
          )}
        </div>

        <button
          onClick={() => setHistory([])}
          title="Clear Terminal"
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {activeTab === 'terminal' ? (
        <>
          {/* Quick Command Chips */}
          <div
            className="flex flex-wrap gap-2 border-b border-slate-800/70 bg-slate-950/80"
            style={{ padding: '12px 22px' }}
          >
            {[
              'ls',
              'help',
              ...Object.keys(config.files).slice(0, 2).map((f) => `cat ${f}`),
              ...Object.keys(config.commandOutputs || {}).slice(0, 2),
            ].map((quick) => (
              <button
                key={quick}
                onClick={() => !disabled && runCommand(quick)}
                className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono-tech text-[11px] text-cyan-300 transition hover:border-cyan-500/50 hover:bg-slate-800"
              >
                {quick}
              </button>
            ))}
          </div>

          {/* Terminal Output */}
          <div
            className="overflow-y-auto font-mono-tech text-xs leading-relaxed text-slate-200"
            style={{
              height: '250px',
              padding: '16px 22px',
              wordBreak: 'break-word',
              overflowWrap: 'anywhere',
            }}
          >
            {history.map((item, i) => (
              <div key={i} className="mb-3">
                {item.cmd && (
                  <div className="text-emerald-400">
                    <span className="text-cyan-400">{config.username}@{config.hostname}</span>:
                    <span className="text-violet-400">{config.workingDir}</span>$ {item.cmd}
                  </div>
                )}
                <pre
                  className="mt-1 whitespace-pre-wrap text-slate-300"
                  style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}
                >
                  {item.out}
                </pre>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Prompt Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2.5 border-t border-slate-800 bg-slate-950"
            style={{ padding: '14px 22px' }}
          >
            <span className="font-mono-tech text-xs font-bold text-emerald-400">$</span>
            <span className="h-3.5 w-1.5 animate-pulse bg-cyan-400/90" aria-hidden="true" />
            <input
              type="text"
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              disabled={disabled}
              placeholder={disabled ? 'Challenge locked' : 'Type bash command (e.g., ls, cat, grep, base64 -d)...'}
              className="flex-1 bg-transparent font-mono-tech text-xs text-white placeholder-slate-500 focus:outline-none"
            />
          </form>
        </>
      ) : (
        <div
          className="overflow-y-auto space-y-3"
          style={{
            height: '295px',
            padding: '16px 22px',
            fontSize: '15px',
            lineHeight: 1.7,
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
          }}
        >
          {config.packetsOrLogs?.map((pkt) => (
            <div
              key={pkt.id}
              className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 font-mono-tech text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="rounded bg-violet-500/20 px-2 py-0.5 font-bold text-violet-300">
                  {pkt.protocol}
                </span>
                <span className="text-slate-400">{pkt.timestamp}</span>
              </div>
              <div className="mt-1.5 text-cyan-300">
                {pkt.source} &rarr; {pkt.dest}
              </div>
              <div className="mt-1 text-slate-200">{pkt.info}</div>
              {pkt.payload && (
                <div className="mt-2 rounded border border-slate-800 bg-slate-950 p-2 text-emerald-300 break-all">
                  Payload: {pkt.payload}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
