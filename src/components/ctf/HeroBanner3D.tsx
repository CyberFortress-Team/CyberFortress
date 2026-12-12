import React, { useEffect, useRef } from 'react';
import { Shield, Swords, Trophy, Layers, Target, CheckCircle2, ArrowLeft, RotateCcw } from 'lucide-react';

interface HeroBanner3DProps {
  totalStages: number;
  totalChallenges: number;
  totalPoints: number;
  userScore: number;
  solvedCount: number;
  onBackToDashboard: () => void;
  onResetCtfProgress: () => void;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  team: 'blue' | 'red';
  size: number;
}

export const HeroBanner3D: React.FC<HeroBanner3DProps> = ({
  totalStages,
  totalChallenges,
  totalPoints,
  userScore,
  solvedCount,
  onBackToDashboard,
  onResetCtfProgress,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;
    let angle = 0;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = rect ? rect.width : 800;
      height = rect ? rect.height : 300;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Pre-generate globe vertices (lat/lon)
    const latLines = 7;
    const lonLines = 12;

    // Pre-generate converging Red vs Blue data particles
    const particles: Particle3D[] = Array.from({ length: 48 }, (_, i) => {
      const team = i % 2 === 0 ? 'blue' : 'red';
      return {
        x: team === 'blue' ? -220 - Math.random() * 180 : 220 + Math.random() * 180,
        y: (Math.random() - 0.5) * 180,
        z: (Math.random() - 0.5) * 160,
        vx: team === 'blue' ? 0.6 + Math.random() * 0.9 : -(0.6 + Math.random() * 0.9),
        vy: (Math.random() - 0.5) * 0.25,
        team,
        size: 1.4 + Math.random() * 1.8,
      };
    });

    const project = (x: number, y: number, z: number, cx: number, cy: number) => {
      const fov = 340;
      const scale = fov / (fov + z + 180);
      return {
        px: cx + x * scale,
        py: cy + y * scale,
        scale,
        z,
      };
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.34;
      angle += 0.008;

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const tilt = 0.28;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      const rotatePoint = (x: number, y: number, z: number) => {
        // Rotate around Y
        const x1 = x * cosA - z * sinA;
        const z1 = x * sinA + z * cosA;
        // Tilt around X
        const y2 = y * cosT - z1 * sinT;
        const z2 = y * sinT + z1 * cosT;
        return { x: x1, y: y2, z: z2 };
      };

      // Draw latitude rings
      for (let i = 1; i < latLines; i++) {
        const phi = (Math.PI * i) / latLines - Math.PI / 2;
        const r = Math.cos(phi) * radius;
        const y = Math.sin(phi) * radius;

        ctx.beginPath();
        const steps = 36;
        for (let s = 0; s <= steps; s++) {
          const theta = (s / steps) * Math.PI * 2;
          const pt = rotatePoint(Math.cos(theta) * r, y, Math.sin(theta) * r);
          const p = project(pt.x, pt.y, pt.z, cx, cy);
          if (s === 0) ctx.moveTo(p.px, p.py);
          else ctx.lineTo(p.px, p.py);
        }
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(25, 199, 243, 0.28)' : 'rgba(244, 63, 94, 0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Draw longitude meridians
      for (let j = 0; j < lonLines; j++) {
        const theta = (j / lonLines) * Math.PI * 2;
        ctx.beginPath();
        const steps = 28;
        for (let s = 0; s <= steps; s++) {
          const phi = (s / steps) * Math.PI - Math.PI / 2;
          const x = Math.cos(phi) * Math.cos(theta) * radius;
          const y = Math.sin(phi) * radius;
          const z = Math.cos(phi) * Math.sin(theta) * radius;
          const pt = rotatePoint(x, y, z);
          const p = project(pt.x, pt.y, pt.z, cx, cy);
          if (s === 0) ctx.moveTo(p.px, p.py);
          else ctx.lineTo(p.px, p.py);
        }
        ctx.strokeStyle = j < lonLines / 2 ? 'rgba(25, 199, 243, 0.32)' : 'rgba(244, 63, 94, 0.32)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Outer orbital clash ring
      ctx.beginPath();
      for (let s = 0; s <= 48; s++) {
        const theta = (s / 48) * Math.PI * 2;
        const rx = Math.cos(theta) * (radius * 1.28);
        const rz = Math.sin(theta) * (radius * 1.28);
        const pt = rotatePoint(rx, 0, rz);
        const p = project(pt.x, pt.y, pt.z, cx, cy);
        if (s === 0) ctx.moveTo(p.px, p.py);
        else ctx.lineTo(p.px, p.py);
      }
      ctx.strokeStyle = 'rgba(124, 92, 252, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Update and draw converging Red vs Blue data particles
      for (const p3 of particles) {
        p3.x += p3.vx;
        p3.y += p3.vy;
        if (p3.team === 'blue' && p3.x > 10) {
          p3.x = -240 - Math.random() * 120;
          p3.y = (Math.random() - 0.5) * 180;
        } else if (p3.team === 'red' && p3.x < -10) {
          p3.x = 240 + Math.random() * 120;
          p3.y = (Math.random() - 0.5) * 180;
        }

        const proj = project(p3.x, p3.y, p3.z, cx, cy);
        const color = p3.team === 'blue' ? '25, 199, 243' : '244, 63, 94';
        ctx.beginPath();
        ctx.arc(proj.px, proj.py, p3.size * proj.scale, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, 0.85)`;
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const progressPct = totalChallenges > 0 ? Math.round((solvedCount / totalChallenges) * 100) : 0;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-[#070d1d] shadow-[0_0_50px_rgba(25,199,243,0.12)]">
      {/* Red vs Blue Ambient Gradients */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 h-full w-1/2 bg-gradient-to-r from-cyan-500/20 via-blue-600/10 to-transparent blur-2xl" />
        <div className="absolute -right-24 top-0 h-full w-1/2 bg-gradient-to-l from-rose-500/20 via-red-600/10 to-transparent blur-2xl" />
        <div className="scanline absolute inset-0 opacity-20" />
      </div>

      {/* 3D Canvas Cyber-Globe */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
      />

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col gap-6" style={{ padding: '24px 28px' }}>
        {/* Top Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/80 px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </button>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-mono-tech uppercase tracking-wider text-cyan-300">
              <Shield className="h-3.5 w-3.5" /> Blue Defense
            </span>
            <span className="text-xs font-bold text-slate-500">VS</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-[11px] font-mono-tech uppercase tracking-wider text-rose-300">
              <Swords className="h-3.5 w-3.5" /> Red Offense
            </span>
            <button
              onClick={onResetCtfProgress}
              title="Reset CTF Progress"
              className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/70 px-2.5 py-1 text-[11px] font-medium text-slate-400 transition hover:border-rose-500/50 hover:text-rose-300"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </div>

        {/* Center Hero Title */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-[11px] font-mono-tech uppercase tracking-widest text-violet-300">
            Sentinel v1.0 • Live Cyber Warfare Operations
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-wider text-white drop-shadow-[0_0_20px_rgba(25,199,243,0.45)] sm:text-5xl">
            <span className="bg-gradient-to-r from-cyan-300 via-white to-rose-400 bg-clip-text text-transparent">
              CYBERFORTRESS CTF ARENA
            </span>
          </h1>
          <p className="mt-2.5 text-sm text-slate-300 sm:text-base">
            10 progressive tactical stages • 100 interactive real-world challenges across Web, OSINT, Crypto, Forensics, Linux, Reverse Engineering &amp; Cloud.
          </p>
        </div>

        {/* Live Global Stats Bar */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-cyan-500/20 bg-slate-950/75 p-3.5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Stages</span>
              <Layers className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="mt-1 font-mono-tech text-xl font-bold text-white">{totalStages}</div>
          </div>

          <div className="rounded-xl border border-violet-500/20 bg-slate-950/75 p-3.5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Challenges</span>
              <Target className="h-4 w-4 text-violet-400" />
            </div>
            <div className="mt-1 font-mono-tech text-xl font-bold text-white">{totalChallenges}</div>
          </div>

          <div className="rounded-xl border border-amber-500/20 bg-slate-950/75 p-3.5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>User Score</span>
              <Trophy className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-1 font-mono-tech text-xl font-bold text-amber-300">
              {userScore.toLocaleString()}{' '}
              <span className="text-xs font-normal text-slate-400">/ {totalPoints.toLocaleString()}</span>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-slate-950/75 p-3.5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Solved Count</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-1 flex items-baseline gap-2 font-mono-tech text-xl font-bold text-emerald-300">
              {solvedCount} <span className="text-xs font-normal text-slate-400">/ {totalChallenges} ({progressPct}%)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
