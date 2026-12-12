import React, { useState, useEffect } from 'react';
import { KeyRound, Copy, Check, ArrowRight } from 'lucide-react';
import { CryptoLabConfig } from '../../types/ctf';

interface CryptoWorkbenchLabProps {
  config: CryptoLabConfig;
  disabled?: boolean;
}

type CryptoTool = 'base64' | 'hex' | 'binary' | 'caesar' | 'xor' | 'rsa';

const modPow = (base: number, exp: number, mod: number): number => {
  let res = 1;
  let b = base % mod;
  let e = exp;
  while (e > 0) {
    if (e & 1) res = (res * b) % mod;
    b = (b * b) % mod;
    e >>= 1;
  }
  return res;
};

const modInverse = (e: number, phi: number): number => {
  for (let d = 1; d < phi; d++) {
    if ((e * d) % phi === 1) return d;
  }
  return -1;
};

export const CryptoWorkbenchLab: React.FC<CryptoWorkbenchLabProps> = ({ config, disabled = false }) => {
  const [tool, setTool] = useState<CryptoTool>(config.defaultTool);
  const [input, setInput] = useState(config.ciphertext);
  const [shift, setShift] = useState(13);
  const [xorKey, setXorKey] = useState(config.parameters?.Key || 'K');
  const [rsaP, setRsaP] = useState(config.parameters?.p || '61');
  const [rsaQ, setRsaQ] = useState(config.parameters?.q || '53');
  const [rsaE, setRsaE] = useState(config.parameters?.e || '17');
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTool(config.defaultTool);
    setInput(config.ciphertext);
    setXorKey(config.parameters?.Key || 'K');
    setRsaP(config.parameters?.p || '61');
    setRsaQ(config.parameters?.q || '53');
    setRsaE(config.parameters?.e || '17');
    setOutput('');
  }, [config]);

  const runDecode = () => {
    if (disabled) return;
    try {
      if (tool === 'base64') {
        setOutput(atob(input.trim()));
      } else if (tool === 'hex') {
        const clean = input.replace(/\s+/g, '');
        let str = '';
        for (let i = 0; i < clean.length; i += 2) {
          str += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
        }
        setOutput(str);
      } else if (tool === 'binary') {
        const parts = input.trim().split(/\s+/);
        setOutput(parts.map((b) => String.fromCharCode(parseInt(b, 2))).join(''));
      } else if (tool === 'caesar') {
        const res = input.replace(/[a-zA-Z]/g, (ch) => {
          const base = ch <= 'Z' ? 65 : 97;
          return String.fromCharCode(((ch.charCodeAt(0) - base - shift + 26) % 26) + base);
        });
        setOutput(res);
      } else if (tool === 'xor') {
        const clean = input.replace(/\s+/g, '');
        const key = xorKey || 'K';
        let res = '';
        for (let i = 0; i < clean.length; i += 2) {
          const byte = parseInt(clean.slice(i, i + 2), 16);
          res += String.fromCharCode(byte ^ key.charCodeAt((i / 2) % key.length));
        }
        setOutput(res);
      } else if (tool === 'rsa') {
        const p = parseInt(rsaP, 10);
        const q = parseInt(rsaQ, 10);
        const e = parseInt(rsaE, 10);
        const n = p * q;
        const phi = (p - 1) * (q - 1);
        const d = modInverse(e, phi);
        if (d < 0) {
          setOutput('Error: Modular inverse d not found.');
          return;
        }
        const blocks = input.trim().split(/\s+/).map(Number);
        const decoded = blocks.map((c) => String.fromCharCode(modPow(c, d, n))).join('');
        setOutput(`n=${n}, phi=${phi}, d=${d}\nPlaintext: ${decoded}`);
      }
    } catch {
      setOutput('Decoding error: verify input format for selected tool.');
    }
  };

  const handleCopyOutput = () => {
    if (!output) return;
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-violet-500/30 bg-[#080d1e] shadow-2xl">
      {/* Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90"
        style={{ padding: '14px 22px' }}
      >
        <div className="flex items-center gap-2 text-xs font-bold text-violet-300">
          <KeyRound className="h-4 w-4" />
          Interactive Crypto Workbench
        </div>
        <div className="flex flex-wrap gap-1">
          {(['base64', 'hex', 'binary', 'caesar', 'xor', 'rsa'] as CryptoTool[]).map((t) => (
            <button
              key={t}
              onClick={() => setTool(t)}
              className={`rounded px-2.5 py-1 font-mono-tech text-[11px] uppercase transition ${
                tool === t
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div
        className="space-y-3 overflow-y-auto"
        style={{
          height: '295px',
          padding: '16px 22px',
          fontSize: '15px',
          lineHeight: 1.7,
          wordBreak: 'break-word',
          overflowWrap: 'anywhere',
        }}
      >
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-300">Ciphertext / Payload Input</label>
            <button
              onClick={() => setInput(config.ciphertext)}
              className="text-[11px] text-cyan-400 hover:underline"
            >
              Reset to Challenge Payload
            </button>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={3}
            disabled={disabled}
            className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono-tech text-xs text-cyan-200 focus:border-violet-500 focus:outline-none"
          />
        </div>

        {/* Tool-specific controls */}
        {tool === 'caesar' && (
          <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
            <span className="text-xs text-slate-300">Backward Shift (ROT):</span>
            <input
              type="range"
              min={0}
              max={25}
              value={shift}
              onChange={(e) => setShift(Number(e.target.value))}
              className="flex-1 accent-violet-500"
            />
            <span className="w-8 text-right font-mono-tech text-xs font-bold text-violet-300">
              {shift}
            </span>
          </div>
        )}

        {tool === 'xor' && (
          <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
            <span className="text-xs text-slate-300">XOR Key (ASCII):</span>
            <input
              type="text"
              value={xorKey}
              onChange={(e) => setXorKey(e.target.value)}
              className="w-32 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono-tech text-xs text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        )}

        {tool === 'rsa' && (
          <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
            <div>
              <label className="text-[10px] text-slate-400">Prime p</label>
              <input
                type="text"
                value={rsaP}
                onChange={(e) => setRsaP(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono-tech text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">Prime q</label>
              <input
                type="text"
                value={rsaQ}
                onChange={(e) => setRsaQ(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono-tech text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">Exponent e</label>
              <input
                type="text"
                value={rsaE}
                onChange={(e) => setRsaE(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono-tech text-xs text-white"
              />
            </div>
          </div>
        )}

        <button
          onClick={runDecode}
          disabled={disabled}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 py-2 text-xs font-bold text-white transition hover:bg-violet-500 disabled:opacity-50"
        >
          Run {tool.toUpperCase()} Decoder <ArrowRight className="h-3.5 w-3.5" />
        </button>

        {/* Output */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-300">Decoded Output</span>
            {output && (
              <button
                onClick={handleCopyOutput}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
          <pre className="min-h-[76px] whitespace-pre-wrap break-all rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono-tech text-xs text-emerald-300">
            {output || 'Click "Run Decoder" to inspect output...'}
          </pre>
        </div>
      </div>
    </div>
  );
};
