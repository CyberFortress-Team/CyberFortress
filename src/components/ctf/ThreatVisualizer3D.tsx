import React, { useEffect, useRef } from 'react';
import { Visualizer3DType } from '../../types/ctf';

interface ThreatVisualizer3DProps {
  type: Visualizer3DType;
  category: string;
  isSolved?: boolean;
}

export const ThreatVisualizer3D: React.FC<ThreatVisualizer3DProps> = ({
  type,
  category,
  isSolved = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let angle = 0;
    const width = 220;
    const height = 130;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const accent = isSolved ? '#20d6a1' : type === 'lock' ? '#a78bfa' : type === 'server' ? '#19c7f3' : '#f43f5e';

    const project = (x: number, y: number, z: number) => {
      const fov = 200;
      const s = fov / (fov + z + 110);
      return { px: width / 2 + x * s, py: height / 2 + y * s };
    };

    const rotY = (x: number, y: number, z: number, a: number) => {
      const c = Math.cos(a);
      const s = Math.sin(a);
      return { x: x * c - z * s, y, z: x * s + z * c };
    };

    const rotX = (x: number, y: number, z: number, a: number) => {
      const c = Math.cos(a);
      const s = Math.sin(a);
      return { x, y: y * c - z * s, z: y * s + z * c };
    };

    const drawEdge = (a: { px: number; py: number }, b: { px: number; py: number }) => {
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      angle += 0.02;

      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;

      if (type === 'cube') {
        const s = 26;
        const verts = [
          [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
          [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
        ].map(([x, y, z]) => {
          const r1 = rotY(x, y, z, angle);
          const r2 = rotX(r1.x, r1.y, r1.z, angle * 0.6);
          return project(r2.x, r2.y, r2.z);
        });
        const edges = [
          [0, 1], [1, 2], [2, 3], [3, 0],
          [4, 5], [5, 6], [6, 7], [7, 4],
          [0, 4], [1, 5], [2, 6], [3, 7],
        ];
        edges.forEach(([i, j]) => drawEdge(verts[i], verts[j]));
      } else if (type === 'server') {
        // 3D Octahedron + orbital ring
        const r = 34;
        const pts = [
          [0, -r, 0], [r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r], [0, r, 0],
        ].map(([x, y, z]) => {
          const r1 = rotY(x, y, z, angle);
          const r2 = rotX(r1.x, r1.y, r1.z, 0.35);
          return project(r2.x, r2.y, r2.z);
        });
        const edges = [
          [0, 1], [0, 2], [0, 3], [0, 4],
          [5, 1], [5, 2], [5, 3], [5, 4],
          [1, 2], [2, 3], [3, 4], [4, 1],
        ];
        edges.forEach(([i, j]) => drawEdge(pts[i], pts[j]));
      } else {
        // 3D Lock wireframe (box body + shackle arc)
        const w = 22, h = 18, d = 10;
        const body = [
          [-w, -2, -d], [w, -2, -d], [w, h + 12, -d], [-w, h + 12, -d],
          [-w, -2, d], [w, -2, d], [w, h + 12, d], [-w, h + 12, d],
        ].map(([x, y, z]) => {
          const r1 = rotY(x, y, z, angle);
          const r2 = rotX(r1.x, r1.y, r1.z, 0.25);
          return project(r2.x, r2.y, r2.z);
        });
        [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(
          ([i, j]) => drawEdge(body[i], body[j])
        );

        // Shackle
        ctx.beginPath();
        for (let i = 0; i <= 12; i++) {
          const t = Math.PI + (i / 12) * Math.PI;
          const sx = Math.cos(t) * 14;
          const sy = Math.sin(t) * 18 - 2;
          const r1 = rotY(sx, sy, 0, angle);
          const r2 = rotX(r1.x, r1.y, r1.z, 0.25);
          const p = project(r2.x, r2.y, r2.z);
          if (i === 0) ctx.moveTo(p.px, p.py);
          else ctx.lineTo(p.px, p.py);
        }
        ctx.stroke();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [type, isSolved]);

  return (
    <div
      className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950/85 px-4 py-2"
      style={{ height: '115px', margin: '14px 0' }}
    >
      <div className="absolute right-3 top-2 text-[10px] font-mono-tech uppercase tracking-wider text-slate-400">
        {isSolved ? 'NEUTRALIZED' : `${category}`}
      </div>
      <canvas ref={canvasRef} className="h-[104px] w-[190px]" />
    </div>
  );
};
