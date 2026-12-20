import React, { useEffect, useRef, useState } from 'react';
import { Ban, Crosshair, FilterX, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { ENTERPRISE_TARGETS } from '../../data/socMockData';
import { SocFramework, SocIncident, TimelineBucket } from '../../types/soc';
import { AiAnalystBar } from './AiAnalystBar';

interface ThreatGlobe3DProps {
  incidents: SocIncident[];
  timelineBuckets: TimelineBucket[];
  selectedBucket: string | null;
  onSelectBucket: (label: string | null) => void;
  isAttackWave: boolean;
  securityScore: number;
  framework: SocFramework;
  onSelectIncident: (incident: SocIncident) => void;
  onBlockIp: (incidentId: string) => void;
  onOpenTimelineLogs?: () => void;
}

interface ProjectedNode {
  incident: SocIncident;
  x: number;
  y: number;
  z: number;
}

const DEG2RAD = Math.PI / 180;

function latLonToVec3(lat: number, lon: number, radius: number) {
  const phi = (90 - lat) * DEG2RAD;
  const theta = (lon + 180) * DEG2RAD;
  return {
    x: -radius * Math.sin(phi) * Math.cos(theta),
    y: radius * Math.cos(phi),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

function rotatePoint(
  p: { x: number; y: number; z: number },
  rotY: number,
  rotX: number
) {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.x * sinY + p.z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

// 760-point luminous dotted Earth
const SPHERE_DOTS = Array.from({ length: 760 }, (_, i) => {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - (i / 759) * 2;
  const r = Math.sqrt(1 - y * y);
  const theta = goldenAngle * i;
  const lon = ((theta * 180) / Math.PI) % 360;
  const lat = Math.asin(y) * (180 / Math.PI);
  const landWeight =
    Math.sin(lat * 0.09 + 0.5) * Math.cos(lon * 0.06) +
    Math.cos(lat * 0.14 - 0.3) * Math.sin(lon * 0.08);
  return {
    x: Math.cos(theta) * r,
    y,
    z: Math.sin(theta) * r,
    isLand: landWeight > -0.15,
  };
});

// Subtle starry deep-space backdrop points
const STAR_FIELD = Array.from({ length: 70 }, (_, i) => ({
  rx: ((i * 73) % 100) / 100,
  ry: ((i * 41) % 100) / 100,
  size: i % 3 === 0 ? 1.2 : 0.7,
  alpha: 0.15 + ((i * 19) % 35) / 100,
}));

export const ThreatGlobe3D: React.FC<ThreatGlobe3DProps> = ({
  incidents,
  timelineBuckets,
  selectedBucket,
  onSelectBucket,
  isAttackWave,
  securityScore,
  framework,
  onSelectIncident,
  onBlockIp,
  onOpenTimelineLogs,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rotYRef = useRef<number>(0.45);
  const rotXRef = useRef<number>(0.22);
  const isDraggingRef = useRef<boolean>(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const projectedNodesRef = useRef<ProjectedNode[]>([]);

  const [hoveredNode, setHoveredNode] = useState<ProjectedNode | null>(null);
  const [pinnedIncident, setPinnedIncident] = useState<SocIncident | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = container.clientWidth;
    let height = container.clientHeight;

    const resize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth;
      height = container.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const render = (time: number) => {
      const t = time * 0.001;
      if (!isDraggingRef.current) {
        rotYRef.current += isAttackWave ? 0.0038 : 0.0018;
      }

      ctx.clearRect(0, 0, width, height);

      // 0. Subtle starry deep-space backdrop
      for (const s of STAR_FIELD) {
        ctx.fillStyle = `rgba(148, 163, 184, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.rx * width, s.ry * height, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      const cx = width * 0.53;
      const cy = height * 0.49;
      const radius = Math.max(88, Math.min(width, height) * 0.42);
      const rotY = rotYRef.current;
      const rotX = rotXRef.current;

      // 1. Luminous cyan/teal atmospheric halo
      const glow = ctx.createRadialGradient(cx, cy, radius * 0.68, cx, cy, radius * 1.42);
      if (isAttackWave) {
        glow.addColorStop(0, 'rgba(255, 42, 95, 0.14)');
        glow.addColorStop(0.55, 'rgba(0, 229, 255, 0.08)');
        glow.addColorStop(1, 'rgba(5, 8, 15, 0)');
      } else {
        glow.addColorStop(0, 'rgba(0, 229, 255, 0.16)');
        glow.addColorStop(0.6, 'rgba(20, 184, 166, 0.06)');
        glow.addColorStop(1, 'rgba(5, 8, 15, 0)');
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.42, 0, Math.PI * 2);
      ctx.fill();

      // 2. Delicate geometric orbital constellation lines
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.28);
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.13)';
      ctx.lineWidth = 0.9;
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.28, radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(0.56);
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.11)';
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.2, radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 3. Dark obsidian globe core
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.3,
        cy - radius * 0.3,
        radius * 0.08,
        cx,
        cy,
        radius
      );
      sphereGrad.addColorStop(0, 'rgba(11, 28, 44, 0.92)');
      sphereGrad.addColorStop(1, 'rgba(5, 8, 15, 0.96)');
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isAttackWave
        ? 'rgba(255, 42, 95, 0.4)'
        : 'rgba(0, 229, 255, 0.24)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // 4. Luminous dotted cyan/teal Earth
      for (let i = 0; i < SPHERE_DOTS.length; i++) {
        const d = SPHERE_DOTS[i];
        const p = rotatePoint(
          { x: d.x * radius, y: d.y * radius, z: d.z * radius },
          rotY,
          rotX
        );
        if (p.z < 0) continue;
        const depth = p.z / radius;
        const alpha = d.isLand ? 0.3 + depth * 0.65 : 0.07 + depth * 0.15;
        ctx.fillStyle = d.isLand
          ? `rgba(0, 229, 255, ${alpha.toFixed(2)})`
          : `rgba(45, 212, 191, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(cx + p.x, cy - p.y, d.isLand ? 1.4 : 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Protected Enterprise Server Nodes
      for (const target of ENTERPRISE_TARGETS) {
        const p = rotatePoint(
          latLonToVec3(target.lat, target.lon, radius),
          rotY,
          rotX
        );
        if (p.z < 0) continue;
        const sx = cx + p.x;
        const sy = cy - p.y;

        ctx.strokeStyle = 'rgba(0, 229, 255, 0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#00e5ff';
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Animated Threat Arcs & Glowing City Nodes
      const nextProjected: ProjectedNode[] = [];

      for (let idx = 0; idx < incidents.length; idx++) {
        const inc = incidents[idx];
        const isResolved = inc.status === 'RESOLVED';

        const srcRaw = latLonToVec3(inc.lat, inc.lon, radius);
        const dstRaw = latLonToVec3(inc.targetLat, inc.targetLon, radius);
        const src = rotatePoint(srcRaw, rotY, rotX);
        const dst = rotatePoint(dstRaw, rotY, rotX);

        if (!isResolved && (src.z > -radius * 0.35 || dst.z > -radius * 0.35)) {
          const sx = cx + src.x;
          const sy = cy - src.y;
          const dx = cx + dst.x;
          const dy = cy - dst.y;

          const midRaw = {
            x: (srcRaw.x + dstRaw.x) * 0.5,
            y: (srcRaw.y + dstRaw.y) * 0.5,
            z: (srcRaw.z + dstRaw.z) * 0.5,
          };
          const midLen = Math.hypot(midRaw.x, midRaw.y, midRaw.z) || 1;
          const lift = radius * 1.32;
          const ctrl = rotatePoint(
            {
              x: (midRaw.x / midLen) * lift,
              y: (midRaw.y / midLen) * lift,
              z: (midRaw.z / midLen) * lift,
            },
            rotY,
            rotX
          );
          const ctrlX = cx + ctrl.x;
          const ctrlY = cy - ctrl.y;

          const isCrit = inc.severity === 'Critical' || inc.severity === 'High';
          ctx.strokeStyle = isCrit
            ? 'rgba(255, 42, 95, 0.7)'
            : 'rgba(0, 229, 255, 0.45)';
          ctx.lineWidth = isCrit ? 1.5 : 1.1;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(ctrlX, ctrlY, dx, dy);
          ctx.stroke();

          const progress = (t * (isCrit ? 0.55 : 0.35) + idx * 0.19) % 1;
          const inv = 1 - progress;
          const px = inv * inv * sx + 2 * inv * progress * ctrlX + progress * progress * dx;
          const py = inv * inv * sy + 2 * inv * progress * ctrlY + progress * progress * dy;

          ctx.fillStyle = isCrit ? '#ff2a5f' : '#00e5ff';
          ctx.beginPath();
          ctx.arc(px, py, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }

        if (src.z >= -radius * 0.1) {
          const sx = cx + src.x;
          const sy = cy - src.y;
          nextProjected.push({ incident: inc, x: sx, y: sy, z: src.z });

          const pulse = 3.2 + Math.sin(t * 4 + idx) * 1.8;
          const nodeColor = isResolved
            ? '#20d6a1'
            : inc.severity === 'Critical' || inc.severity === 'High'
            ? '#ff2a5f'
            : '#00e5ff';

          ctx.strokeStyle = nodeColor;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(sx, sy, pulse + 1.6, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = nodeColor;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      projectedNodesRef.current = nextProjected;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [incidents, isAttackWave]);

  const findNearestNode = (clientX: number, clientY: number): ProjectedNode | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;

    let closest: ProjectedNode | null = null;
    let minDist = 18;
    for (const node of projectedNodesRef.current) {
      const dist = Math.hypot(node.x - mx, node.y - my);
      if (dist < minDist) {
        minDist = dist;
        closest = node;
      }
    }
    return closest;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDraggingRef.current) {
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      rotYRef.current += dx * 0.008;
      rotXRef.current = Math.max(-0.85, Math.min(0.85, rotXRef.current + dy * 0.006));
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      return;
    }
    setHoveredNode(findNearestNode(e.clientX, e.clientY));
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findNearestNode(e.clientX, e.clientY);
    setPinnedIncident(hit ? hit.incident : null);
  };

  const activeTooltipIncident =
    incidents.find((i) => i.id === (hoveredNode?.incident.id ?? pinnedIncident?.id)) ??
    hoveredNode?.incident ??
    pinnedIncident;
  const maxAttack = Math.max(...timelineBuckets.map((b) => b.attackCount), 90);

  return (
    <div className="soc-card soc-globe-card min-h-[410px] flex-1 flex flex-col overflow-hidden relative">
      {/* 3D Canvas Stage */}
      <div ref={containerRef} className="soc-globe-stage relative flex-1 min-h-[345px] w-full">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={() => {
            isDraggingRef.current = false;
          }}
          onMouseLeave={() => {
            isDraggingRef.current = false;
            setHoveredNode(null);
          }}
          onClick={handleClick}
          className={`w-full h-full block ${hoveredNode ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
        />

        {/* Top-Left Main Overlay Title (18px corner padding) */}
        <div className="soc-globe-title absolute top-[18px] left-[18px] pointer-events-none max-w-[360px]">
          <h1 className="soc-hero-title">
            Security Operations Center
          </h1>
          <p className="soc-hero-subtitle">
            Simulated Security Events and Incident Triage
          </p>
        </div>

        {/* Floating Bottom-Left Overlay Card: Threat Activity Timeline (width: 245px; padding: 14px 16px;) */}
        <div className="soc-globe-timeline absolute bottom-[16px] left-[18px] w-[245px] rounded-xl bg-[#0a0f1a]/92 border border-white/12 px-[16px] py-[14px] backdrop-blur-md z-10 box-border overflow-hidden">
          <div className="flex items-center justify-between gap-2 mb-[10px]">
            <button
              type="button"
              onClick={onOpenTimelineLogs}
              className="soc-card-title text-[#e2e8f0] hover:text-[#00e5ff] m-0! truncate text-left cursor-pointer transition-colors"
              title="Open SIEM Event Stream"
            >
              Threat Activity Timeline
            </button>
            {selectedBucket ? (
              <button
                type="button"
                onClick={() => onSelectBucket(null)}
                className="text-[10px] font-mono-tech text-[#00e5ff] hover:underline flex items-center gap-1 cursor-pointer shrink-0"
              >
                <FilterX className="w-3 h-3" />
                {selectedBucket}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenTimelineLogs}
                className="text-[10px] font-mono-tech text-[#00e5ff] hover:underline cursor-pointer shrink-0"
              >
                Logs →
              </button>
            )}
          </div>

          {/* Stacked Mini Bar Charts (Cyan & Teal spikes) */}
          <div className="space-y-1.5">
            <div className="h-8 flex items-end gap-1.5">
              {timelineBuckets.map((b) => {
                const h = Math.max(18, Math.round((b.attackCount / maxAttack) * 100));
                const active = selectedBucket === b.label;
                return (
                  <button
                    key={`${b.id}-top`}
                    type="button"
                    onClick={() => onSelectBucket(active ? null : b.label)}
                    title={`${b.label}: ${b.attackCount} spikes`}
                    className={`flex-1 h-full flex items-end rounded-sm transition-all cursor-pointer ${
                      active ? 'ring-1 ring-[#00e5ff]' : ''
                    }`}
                  >
                    <div
                      className={`w-full rounded-t-sm ${
                        b.isSpike ? 'bg-[#ff2a5f]' : 'bg-[#00e5ff]'
                      }`}
                      style={{ height: `${h}%` }}
                    />
                  </button>
                );
              })}
            </div>

            <div className="h-5 flex items-end gap-1.5 border-t border-white/8 pt-1">
              {timelineBuckets.map((b) => {
                const h = Math.max(20, Math.round((b.telemetryBaseline / maxAttack) * 100));
                return (
                  <div key={`${b.id}-bot`} className="flex-1 h-full flex items-end">
                    <div
                      className="w-full rounded-t-sm bg-[#14b8a6]/75"
                      style={{ height: `${h}%` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sleek Threat Node HUD Card for Hovered / Pinned Globe Node */}
        {activeTooltipIncident && (
          <div className="absolute top-[18px] right-[18px] w-[264px] rounded-xl bg-[#0a0f1a]/95 border border-white/15 p-[16px] shadow-2xl backdrop-blur-md z-10 box-border overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span
                className={`text-[10.5px] font-mono-tech font-semibold px-2 py-0.5 rounded-md border flex items-center gap-1.5 ${
                  activeTooltipIncident.status === 'RESOLVED'
                    ? 'bg-[#20d6a1]/15 text-[#20d6a1] border-[#20d6a1]/35'
                    : 'bg-[#ff2a5f]/15 text-[#ff2a5f] border-[#ff2a5f]/35'
                }`}
              >
                {activeTooltipIncident.status === 'RESOLVED' ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#20d6a1]" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5" />
                )}
                {activeTooltipIncident.status === 'RESOLVED'
                  ? 'BLOCKED'
                  : `Score ${activeTooltipIncident.threatScore}`}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono-tech text-slate-400">
                  {activeTooltipIncident.id}
                </span>
                {pinnedIncident && (
                  <button
                    type="button"
                    onClick={() => setPinnedIncident(null)}
                    className="p-0.5 rounded text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Close Node HUD"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5 text-[11.5px] font-mono-tech">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 shrink-0">Source IP:</span>
                <span className="text-slate-100 truncate">{activeTooltipIncident.sourceIp}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 shrink-0">Country:</span>
                <span className="text-[#00e5ff] truncate">{activeTooltipIncident.sourceCountry}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 shrink-0">Vector:</span>
                <span className="text-amber-300 truncate">{activeTooltipIncident.attackVector}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 shrink-0">MITRE ID:</span>
                <span className="text-slate-200 truncate">{activeTooltipIncident.mitreId}</span>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              {activeTooltipIncident.status !== 'RESOLVED' && (
                <button
                  type="button"
                  onClick={() => onBlockIp(activeTooltipIncident.id)}
                  className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#ff2a5f]/20 hover:bg-[#ff2a5f]/30 text-[#ff2a5f] border border-[#ff2a5f]/45 text-[11.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Block IP
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectIncident(activeTooltipIncident)}
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#00e5ff]/15 hover:bg-[#00e5ff]/25 text-[#00e5ff] border border-[#00e5ff]/35 text-[11.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
                Inspect
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Docked AI Prompt Bar at Bottom of Globe Canvas */}
      <AiAnalystBar
        incidents={incidents}
        securityScore={securityScore}
        framework={framework}
        isAttackWave={isAttackWave}
        onFocusIncident={onSelectIncident}
      />
    </div>
  );
};
