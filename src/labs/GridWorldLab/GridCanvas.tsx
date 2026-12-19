import React, { useEffect, useRef } from 'react';
import {
  ACTION_DELTAS,
  type CellType,
  type GridAgent,
  type GridCoord,
  type GridWorldEnv,
} from '../../rl/gridworld';

export interface GridLayerOptions {
  heatmap: boolean;
  qTriangles: boolean;
  arrows: boolean;
  ripples: boolean;
  greedyPath: boolean;
}

interface GridCanvasProps {
  env: GridWorldEnv;
  agent: GridAgent;
  renderTick: number;
  layers: GridLayerOptions;
  activeBrush: CellType;
  accentColor: string;
  hoveredCell: GridCoord | null;
  onHoverCell: (coord: GridCoord | null) => void;
  onPaintCell: (r: number, c: number) => void;
  compact?: boolean;
}

function qToDarkColor(q: number, alphaScale = 0.44): string {
  if (Math.abs(q) < 0.05) return 'rgba(0,0,0,0)';
  if (q > 0) {
    const t = Math.min(1, q / 24);
    return `rgba(16, 185, 129, ${(0.09 + t * alphaScale).toFixed(3)})`;
  }
  const t = Math.min(1, Math.abs(q) / 42);
  return `rgba(244, 63, 94, ${(0.08 + t * alphaScale).toFixed(3)})`;
}

export const GridCanvas: React.FC<GridCanvasProps> = ({
  env,
  agent,
  renderTick,
  layers,
  accentColor,
  hoveredCell,
  onHoverCell,
  onPaintCell,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintingRef = useRef(false);

  const cellSize = compact ? 44 : 58;
  const logicalW = env.cols * cellSize;
  const logicalH = env.rows * cellSize;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(logicalW * dpr);
    canvas.height = Math.round(logicalH * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Deep obsidian tactical backdrop
    ctx.fillStyle = '#090C11';
    ctx.fillRect(0, 0, logicalW, logicalH);

    const gap = 1.5;

    // 1. Render cells, terrain, heatmaps, Q-triangles, arrows
    for (let r = 0; r < env.rows; r++) {
      for (let c = 0; c < env.cols; c++) {
        const x = c * cellSize;
        const y = r * cellSize;
        const tx = x + gap;
        const ty = y + gap;
        const ts = cellSize - gap * 2;
        const rad = 5;
        const type = env.cells[r][c];

        // Tile base surface
        ctx.beginPath();
        ctx.roundRect(tx, ty, ts, ts, rad);
        if (type === 'wall') {
          const grad = ctx.createLinearGradient(tx, ty, tx, ty + ts);
          grad.addColorStop(0, '#333C4B');
          grad.addColorStop(1, '#1E242E');
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.1)';
          ctx.lineWidth = 1;
          ctx.stroke();
          // Recessed architectural inset
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.roundRect(tx + 5, ty + 5, ts - 10, ts - 10, 3);
          ctx.fill();
        } else if (type === 'cliff') {
          ctx.fillStyle = '#241017';
          ctx.fill();
          // Crisp crimson hazard chevrons clipped to tile
          ctx.save();
          ctx.clip();
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.34)';
          ctx.lineWidth = 2.6;
          for (let k = -ts; k < ts * 2; k += 10) {
            ctx.beginPath();
            ctx.moveTo(tx + k, ty);
            ctx.lineTo(tx + k - ts, ty + ts);
            ctx.stroke();
          }
          ctx.restore();
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(tx, ty, ts, ts, rad);
          ctx.stroke();
        } else if (type === 'mud') {
          ctx.fillStyle = '#251E15';
          ctx.fill();
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.25)';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (type === 'goal') {
          ctx.fillStyle = '#0D2923';
          ctx.fill();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else if (type === 'gem') {
          ctx.fillStyle = '#29200F';
          ctx.fill();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#141A24';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.045)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        const isWalkable = type !== 'wall' && type !== 'cliff' && type !== 'goal' && type !== 'gem';

        // X-Ray Overlays: 4-Way Q-Triangles OR Value Heatmap
        if (isWalkable) {
          const q = agent.getQ(r, c);
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(tx, ty, ts, ts, rad);
          ctx.clip();

          if (layers.qTriangles) {
            const cx = x + cellSize / 2;
            const cy = y + cellSize / 2;
            const tris: [number, [number, number], [number, number]][] = [
              [0, [tx, ty], [tx + ts, ty]],
              [1, [tx + ts, ty], [tx + ts, ty + ts]],
              [2, [tx + ts, ty + ts], [tx, ty + ts]],
              [3, [tx, ty + ts], [tx, ty]],
            ];
            for (const [a, p1, p2] of tris) {
              ctx.fillStyle = qToDarkColor(q[a], 0.56);
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.lineTo(p1[0], p1[1]);
              ctx.lineTo(p2[0], p2[1]);
              ctx.closePath();
              ctx.fill();
            }
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(tx + ts, ty + ts);
            ctx.moveTo(tx + ts, ty);
            ctx.lineTo(tx, ty + ts);
            ctx.stroke();
          } else if (layers.heatmap) {
            const v = agent.getStateValue(r, c);
            ctx.fillStyle = qToDarkColor(v, 0.48);
            ctx.fillRect(tx, ty, ts, ts);
          }

          ctx.restore();

          // X-Ray Layer: TD-Error Pulse Ring
          if (layers.ripples) {
            const pulse = agent.tdPulses[agent.idx(r, c)];
            if (Math.abs(pulse) > 0.04) {
              const alpha = Math.min(0.8, Math.abs(pulse) * 0.8);
              ctx.strokeStyle =
                pulse > 0
                  ? `rgba(52, 211, 153, ${alpha.toFixed(2)})`
                  : `rgba(251, 113, 133, ${alpha.toFixed(2)})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.roundRect(tx + 2, ty + 2, ts - 4, ts - 4, 4);
              ctx.stroke();
            }
          }
        }

        // Special terrain emblems
        const cx = x + cellSize / 2;
        const cy = y + cellSize / 2;

        if (type === 'goal') {
          // Luminous emerald radial aura
          const glow = ctx.createRadialGradient(cx, cy - 2, 2, cx, cy - 2, cellSize * 0.42);
          glow.addColorStop(0, 'rgba(52, 211, 153, 0.42)');
          glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(tx, ty, ts, ts);

          const dr = cellSize * 0.22;
          ctx.fillStyle = '#10B981';
          ctx.beginPath();
          ctx.moveTo(cx, cy - dr - 3);
          ctx.lineTo(cx + dr, cy - 3);
          ctx.lineTo(cx, cy + dr - 3);
          ctx.lineTo(cx - dr, cy - 3);
          ctx.closePath();
          ctx.fill();

          // Specular facet
          ctx.fillStyle = '#A7F3D0';
          ctx.beginPath();
          ctx.moveTo(cx, cy - dr - 3);
          ctx.lineTo(cx + dr * 0.48, cy - 3);
          ctx.lineTo(cx, cy - 3);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#6EE7B7';
          ctx.font = `700 ${compact ? 8.5 : 10}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText('+30', cx, y + cellSize - 5);
        } else if (type === 'gem') {
          const glow = ctx.createRadialGradient(cx, cy - 2, 2, cx, cy - 2, cellSize * 0.4);
          glow.addColorStop(0, 'rgba(251, 191, 36, 0.36)');
          glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(tx, ty, ts, ts);

          const dr = cellSize * 0.19;
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.moveTo(cx, cy - dr - 3);
          ctx.lineTo(cx + dr, cy - 3);
          ctx.lineTo(cx, cy + dr - 3);
          ctx.lineTo(cx - dr, cy - 3);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#FEF3C7';
          ctx.beginPath();
          ctx.moveTo(cx, cy - dr - 3);
          ctx.lineTo(cx + dr * 0.48, cy - 3);
          ctx.lineTo(cx, cy - 3);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#FCD34D';
          ctx.font = `700 ${compact ? 8.5 : 10}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText('+12', cx, y + cellSize - 5);
        } else if (type === 'cliff') {
          ctx.fillStyle = '#FDA4AF';
          ctx.font = `700 ${compact ? 8.5 : 10}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('-100', cx, cy);
          ctx.textBaseline = 'alphabetic';
        } else if (type === 'mud') {
          ctx.fillStyle = '#F59E0B';
          ctx.globalAlpha = 0.78;
          ctx.font = `600 ${compact ? 8.5 : 9.5}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'right';
          ctx.fillText('-4', x + cellSize - 5, y + cellSize - 5);
          ctx.globalAlpha = 1;
        } else if (type === 'start') {
          ctx.fillStyle = '#38BDF8';
          ctx.font = `700 ${compact ? 8.5 : 10}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'left';
          ctx.fillText('S', x + 6, y + 14);
        }

        // X-Ray Layer: Policy Vector Arrows
        if (isWalkable && layers.arrows) {
          const best = agent.getBestAction(r, c);
          if (best !== null) {
            const d = ACTION_DELTAS[best];
            const len = cellSize * 0.21;
            const sx = cx - d.dc * len * 0.55;
            const sy = cy - d.dr * len * 0.55;
            const ex = cx + d.dc * len;
            const ey = cy + d.dr * len;
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
            ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
            ctx.lineWidth = compact ? 1.4 : 1.7;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            const angle = Math.atan2(ey - sy, ex - sx);
            const head = compact ? 4 : 5;
            ctx.beginPath();
            ctx.moveTo(ex, ey);
            ctx.lineTo(ex - head * Math.cos(angle - 0.55), ey - head * Math.sin(angle - 0.55));
            ctx.lineTo(ex - head * Math.cos(angle + 0.55), ey - head * Math.sin(angle + 0.55));
            ctx.closePath();
            ctx.fill();
          }
        }

        // Hover focus frame
        if (hoveredCell && hoveredCell.r === r && hoveredCell.c === c) {
          ctx.strokeStyle = '#F8FAFC';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(tx + 0.5, ty + 0.5, ts - 1, ts - 1, rad);
          ctx.stroke();
        }
      }
    }

    // 2. X-Ray Layer: Luminous Greedy Optimal Path Ribbon
    if (layers.greedyPath) {
      const greedyPath = agent.getGreedyPath(env);
      if (greedyPath.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Soft outer luminous halo
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = 0.26;
        ctx.lineWidth = compact ? 9 : 11;
        ctx.beginPath();
        greedyPath.forEach((p, idx) => {
          const px = p.c * cellSize + cellSize / 2;
          const py = p.r * cellSize + cellSize / 2;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        // Crisp glowing core
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = compact ? 2.8 : 3.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Live Agent Trail
    if (agent.trail.length >= 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.32)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      agent.trail.forEach((p, idx) => {
        const px = p.c * cellSize + cellSize / 2;
        const py = p.r * cellSize + cellSize / 2;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    // 4. Explorer Probe Avatar (Luminous Dual-Ring)
    const ax = agent.agentPos.c * cellSize + cellSize / 2;
    const ay = agent.agentPos.r * cellSize + cellSize / 2;
    const wasExplore = agent.lastTrace?.wasExploration ?? false;
    const avatarR = cellSize * 0.25;
    const coreColor = wasExplore ? '#FBBF24' : accentColor;

    // Outer optical glow
    const halo = ctx.createRadialGradient(ax, ay, avatarR * 0.4, ax, ay, avatarR + 10);
    halo.addColorStop(0, wasExplore ? 'rgba(251, 191, 36, 0.55)' : 'rgba(56, 189, 248, 0.45)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(ax, ay, avatarR + 10, 0, Math.PI * 2);
    ctx.fill();

    // Probe body
    ctx.beginPath();
    ctx.arc(ax, ay, avatarR, 0, Math.PI * 2);
    ctx.fillStyle = coreColor;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#090C11';
    ctx.stroke();

    // Inner specular visor dot
    ctx.beginPath();
    ctx.arc(ax, ay, avatarR * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.restore();
  }, [env, agent, renderTick, layers, accentColor, hoveredCell, logicalW, logicalH, cellSize, compact]);

  const getCellFromEvent = (e: React.PointerEvent<HTMLCanvasElement>): GridCoord | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = logicalW / rect.width;
    const scaleY = logicalH / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;
    const c = Math.floor(px / cellSize);
    const r = Math.floor(py / cellSize);
    if (r >= 0 && r < env.rows && c >= 0 && c < env.cols) {
      return { r, c };
    }
    return null;
  };

  return (
    <canvas
      ref={canvasRef}
      className="grid-canvas"
      style={{ maxWidth: logicalW }}
      onPointerDown={(e) => {
        paintingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        const cell = getCellFromEvent(e);
        if (cell) onPaintCell(cell.r, cell.c);
      }}
      onPointerMove={(e) => {
        const cell = getCellFromEvent(e);
        onHoverCell(cell);
        if (paintingRef.current && cell) {
          onPaintCell(cell.r, cell.c);
        }
      }}
      onPointerUp={() => {
        paintingRef.current = false;
      }}
      onPointerLeave={() => {
        paintingRef.current = false;
        onHoverCell(null);
      }}
    />
  );
};
