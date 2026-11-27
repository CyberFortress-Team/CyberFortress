import React, { useState, useEffect } from 'react';
import {
  Globe,
  Code2,
  FileText,
  Cookie,
  Maximize2,
  Minimize2,
  Send,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { BrowserLabConfig, BrowserEndpoint } from '../../types/ctf';

interface TargetBrowserLabProps {
  config: BrowserLabConfig;
  disabled?: boolean;
}

type BrowserTab = 'app' | 'source' | 'headers' | 'cookies';

export const TargetBrowserLab: React.FC<TargetBrowserLabProps> = ({ config, disabled = false }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<BrowserTab>('app');
  const [urlInput, setUrlInput] = useState(config.initialUrl);
  const [activeEndpoint, setActiveEndpoint] = useState<BrowserEndpoint | null>(null);

  // Interactive form states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Editable request headers & cookies & JWT
  const [reqHeaders, setReqHeaders] = useState<Record<string, string>>(config.requestHeaders);
  const [cookies, setCookies] = useState(config.cookies);
  const [jwtText, setJwtText] = useState(
    config.jwtPayload ? JSON.stringify(config.jwtPayload, null, 2) : ''
  );

  const [simResult, setSimResult] = useState<{ ok: boolean; banner: string; body: string } | null>(
    null
  );

  // Reset internal state when challenge config changes
  useEffect(() => {
    setUrlInput(config.initialUrl);
    setActiveEndpoint(null);
    setUsername('');
    setPassword('');
    setSearchQuery('');
    setReqHeaders(config.requestHeaders);
    setCookies(config.cookies);
    setJwtText(config.jwtPayload ? JSON.stringify(config.jwtPayload, null, 2) : '');
    setSimResult(null);
    setActiveTab('app');
  }, [config]);

  const navigateToUrl = (rawUrl: string) => {
    setUrlInput(rawUrl);
    const matched = config.endpoints?.find((ep) => rawUrl.includes(ep.path));
    if (matched) {
      setActiveEndpoint(matched);
      setSimResult(null);
      setActiveTab('app');
      return;
    }
    setActiveEndpoint(null);

    if (config.trigger?.matchType === 'url_idor') {
      if (rawUrl.toLowerCase().includes(config.trigger.matchPattern.toLowerCase())) {
        setSimResult({
          ok: true,
          banner: config.trigger.successBanner,
          body: config.trigger.successBody,
        });
      } else {
        setSimResult({
          ok: false,
          banner: '200 OK',
          body: config.trigger.failureBody,
        });
      }
      setActiveTab('app');
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!config.trigger || disabled) return;

    if (config.trigger.matchType === 'login_sqli') {
      const combined = `${username} ${password}`.toLowerCase();
      if (combined.includes(config.trigger.matchPattern.toLowerCase()) || combined.includes("' or 1=1")) {
        setSimResult({ ok: true, banner: config.trigger.successBanner, body: config.trigger.successBody });
      } else {
        setSimResult({ ok: false, banner: '401 Unauthorized', body: config.trigger.failureBody });
      }
    } else if (config.trigger.matchType === 'login_creds') {
      const creds = `${username.trim()}:${password.trim()}`;
      if (creds.toLowerCase() === config.trigger.matchPattern.toLowerCase()) {
        setSimResult({ ok: true, banner: config.trigger.successBanner, body: config.trigger.successBody });
      } else {
        setSimResult({ ok: false, banner: '401 Unauthorized', body: config.trigger.failureBody });
      }
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!config.trigger || disabled) return;
    const q = searchQuery.toLowerCase();
    if (q.includes('<script>') || q.includes('onerror=') || q.includes(config.trigger.matchPattern.toLowerCase())) {
      setSimResult({ ok: true, banner: config.trigger.successBanner, body: config.trigger.successBody });
    } else {
      setSimResult({ ok: false, banner: '200 OK', body: config.trigger.failureBody });
    }
  };

  const handleApplyHeaders = () => {
    if (!config.trigger || config.trigger.matchType !== 'header_tamper') return;
    const [targetKey, targetVal] = config.trigger.matchPattern.toLowerCase().split('=');
    const matched = Object.entries(reqHeaders).some(
      ([k, v]) => k.toLowerCase() === targetKey && v.trim().toLowerCase() === targetVal
    );
    if (matched) {
      setSimResult({ ok: true, banner: config.trigger.successBanner, body: config.trigger.successBody });
    } else {
      setSimResult({ ok: false, banner: '403 / 429', body: config.trigger.failureBody });
    }
    setActiveTab('app');
  };

  const handleApplyCookiesOrJwt = () => {
    if (!config.trigger) return;

    if (config.trigger.matchType === 'cookie_tamper') {
      const [targetName, targetVal] = config.trigger.matchPattern.toLowerCase().split('=');
      const matched = cookies.some(
        (c) => c.name.toLowerCase() === targetName && c.value.trim().toLowerCase() === targetVal
      );
      setSimResult(
        matched
          ? { ok: true, banner: config.trigger.successBanner, body: config.trigger.successBody }
          : { ok: false, banner: '403 Forbidden', body: config.trigger.failureBody }
      );
      setActiveTab('app');
    } else if (config.trigger.matchType === 'jwt_tamper') {
      try {
        const parsed = JSON.parse(jwtText);
        const [k, v] = config.trigger.matchPattern.split('=');
        const actual = String(parsed[k]);
        const matched = actual.toLowerCase() === v.toLowerCase();
        setSimResult(
          matched
            ? { ok: true, banner: config.trigger.successBanner, body: config.trigger.successBody }
            : { ok: false, banner: '403 Forbidden', body: config.trigger.failureBody }
        );
        setActiveTab('app');
      } catch {
        setSimResult({ ok: false, banner: 'Invalid JSON', body: 'JWT payload must be valid JSON.' });
        setActiveTab('app');
      }
    }
  };

  const browserContent = (
    <div className="flex flex-col overflow-hidden rounded-xl border border-cyan-500/30 bg-[#080f20] shadow-2xl">
      {/* Browser Top Chrome */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95"
        style={{ padding: '14px 22px' }}
      >
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="ml-2 text-xs font-semibold text-cyan-300">{config.appTitle}</span>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
        >
          {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          {isExpanded ? 'Exit Fullscreen' : 'View Target Site / Expand'}
        </button>
      </div>

      {/* URL Bar */}
      <div
        className="flex items-center gap-2 border-b border-slate-800 bg-slate-950/90"
        style={{ padding: '12px 22px' }}
      >
        <Globe className="h-4 w-4 shrink-0 text-cyan-400" />
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') navigateToUrl(urlInput);
          }}
          disabled={disabled}
          className="w-full rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono-tech text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
        />
        <button
          onClick={() => navigateToUrl(urlInput)}
          disabled={disabled}
          className="inline-flex items-center gap-1 rounded-md bg-cyan-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-50"
        >
          Go <ExternalLink className="h-3 w-3" />
        </button>
      </div>

      {/* Quick Endpoints Strip if present */}
      {config.endpoints && config.endpoints.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800/80 bg-slate-900/50 px-3 py-1.5">
          <span className="text-[10px] font-mono-tech uppercase text-slate-400">Discovered Routes:</span>
          {config.endpoints.map((ep) => (
            <button
              key={ep.path}
              onClick={() => {
                const origin = new URL(config.initialUrl).origin;
                navigateToUrl(`${origin}${ep.path}`);
              }}
              className={`rounded border px-2 py-0.5 font-mono-tech text-[11px] transition ${
                activeEndpoint?.path === ep.path
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-cyan-500/50'
              }`}
            >
              {ep.method} {ep.path}
            </button>
          ))}
        </div>
      )}

      {/* Inspector Tabs */}
      <div className="flex border-b border-slate-800 bg-slate-900/60 px-2">
        {[
          { id: 'app', label: 'Target App', icon: Globe },
          { id: 'source', label: 'HTML Source', icon: Code2 },
          { id: 'headers', label: 'HTTP Headers', icon: FileText },
          { id: 'cookies', label: 'Cookies / JWT', icon: Cookie },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as BrowserTab)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition ${
                active
                  ? 'border-cyan-400 text-cyan-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div
        className="overflow-y-auto"
        style={{
          height: isExpanded ? 'calc(85vh - 180px)' : '250px',
          padding: '16px 22px',
          fontSize: '15px',
          lineHeight: 1.7,
          wordBreak: 'break-word',
          overflowWrap: 'anywhere',
        }}
      >
        {activeTab === 'app' && (
          <div className="space-y-4">
            {activeEndpoint ? (
              <div className="rounded-lg border border-slate-700 bg-slate-900/90 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono-tech text-xs font-bold text-cyan-300">
                    {activeEndpoint.method} {activeEndpoint.path}
                  </span>
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono-tech text-[11px] text-emerald-300">
                    HTTP {activeEndpoint.status}
                  </span>
                </div>
                <div
                  className="prose prose-invert max-w-none font-mono-tech text-xs text-slate-200"
                  dangerouslySetInnerHTML={{ __html: activeEndpoint.bodyHtml }}
                />
              </div>
            ) : (
              <>
                {config.interactionMode === 'login' && (
                  <form
                    onSubmit={handleLoginSubmit}
                    className="mx-auto max-w-sm space-y-3 rounded-xl border border-slate-700/80 bg-slate-900/80 p-4"
                  >
                    <h4 className="text-sm font-bold text-white">{config.appTitle} — Sign In</h4>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">Username</label>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="admin"
                        disabled={disabled}
                        className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono-tech text-xs text-white focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">Password / PIN</label>
                      <input
                        type="text"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••"
                        disabled={disabled}
                        className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono-tech text-xs text-white focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={disabled}
                      className="w-full rounded-md bg-cyan-600 py-1.5 text-xs font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-50"
                    >
                      Authenticate
                    </button>
                  </form>
                )}

                {config.interactionMode === 'search' && (
                  <form
                    onSubmit={handleSearchSubmit}
                    className="mx-auto max-w-md space-y-3 rounded-xl border border-slate-700/80 bg-slate-900/80 p-4"
                  >
                    <h4 className="text-sm font-bold text-white">{config.appTitle}</h4>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search query or XSS payload..."
                        disabled={disabled}
                        className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono-tech text-xs text-white focus:border-cyan-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={disabled}
                        className="rounded-md bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500"
                      >
                        Search
                      </button>
                    </div>
                  </form>
                )}

                {(config.interactionMode === 'inspector' ||
                  config.interactionMode === 'profile' ||
                  config.interactionMode === 'api') && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                    <div className="mb-2 text-xs font-semibold text-slate-400">Rendered Response Preview</div>
                    <div
                      className="font-mono-tech text-xs text-slate-200"
                      dangerouslySetInnerHTML={{ __html: config.htmlSource }}
                    />
                  </div>
                )}
              </>
            )}

            {simResult && (
              <div
                className={`rounded-xl border p-3.5 ${
                  simResult.ok
                    ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  {simResult.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                  )}
                  {simResult.banner}
                </div>
                <p className="mt-1.5 font-mono-tech text-xs">{simResult.body}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'source' && (
          <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono-tech text-xs text-cyan-200">
            {config.htmlSource}
          </pre>
        )}

        {activeTab === 'headers' && (
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-cyan-300">Request Headers (Editable)</span>
                <button
                  onClick={handleApplyHeaders}
                  disabled={disabled}
                  className="inline-flex items-center gap-1 rounded bg-cyan-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-cyan-500"
                >
                  <Send className="h-3 w-3" /> Send Request
                </button>
              </div>
              <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950 p-3">
                {Object.entries(reqHeaders).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-2">
                    <span className="w-40 shrink-0 font-mono-tech text-xs text-slate-400">{k}:</span>
                    <input
                      type="text"
                      value={v}
                      onChange={(e) => setReqHeaders((prev) => ({ ...prev, [k]: e.target.value }))}
                      className="flex-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono-tech text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-emerald-300">Response Headers</span>
              <div className="space-y-1 rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono-tech text-xs">
                {Object.entries(activeEndpoint ? activeEndpoint.responseHeaders : config.responseHeaders).map(
                  ([k, v]) => (
                    <div key={k}>
                      <span className="text-slate-400">{k}: </span>
                      <span className="text-emerald-300">{v}</span>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'cookies' && (
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-300">Browser Cookies (Editable)</span>
                <button
                  onClick={handleApplyCookiesOrJwt}
                  disabled={disabled}
                  className="rounded bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-500"
                >
                  Apply &amp; Reload
                </button>
              </div>
              {cookies.length === 0 ? (
                <p className="text-xs text-slate-500">No cookies set for this origin.</p>
              ) : (
                <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950 p-3">
                  {cookies.map((c, idx) => (
                    <div key={c.name} className="flex items-center gap-2">
                      <span className="w-32 shrink-0 font-mono-tech text-xs text-amber-300">{c.name}:</span>
                      <input
                        type="text"
                        value={c.value}
                        onChange={(e) => {
                          const next = [...cookies];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setCookies(next);
                        }}
                        className="flex-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono-tech text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {config.jwtPayload && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-violet-300">Decoded JWT Payload (JSON)</span>
                  <button
                    onClick={handleApplyCookiesOrJwt}
                    disabled={disabled}
                    className="rounded bg-violet-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-500"
                  >
                    Apply JWT Changes
                  </button>
                </div>
                <textarea
                  value={jwtText}
                  onChange={(e) => setJwtText(e.target.value)}
                  rows={6}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono-tech text-xs text-violet-200 focus:border-violet-500 focus:outline-none"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (isExpanded) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
        <div className="h-[85vh] w-full max-w-5xl">{browserContent}</div>
      </div>
    );
  }

  return <div>{browserContent}</div>;
};
