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

function qToColor(q: number, alphaScale = 0.42): string {
  if (Math.abs(q) < 0.05) return 'rgba(0,0,0,0)';
  if (q > 0) {
    const t = Math.min(1, q / 24);
    return `rgba(16, 185, 129, ${(0.08 + t * alphaScale).toFixed(3)})`;
  }
  const t = Math.min(1, Math.abs(q) / 40);
  return `rgba(225, 29, 72, ${(0.07 + t * alphaScale).toFixed(3)})`;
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

    // Clear board
    ctx.fillStyle = '#FAF8F4';
    ctx.fillRect(0, 0, logicalW, logicalH);

    // 1. Draw cells, heatmaps, and Q-triangles
    for (let r = 0; r < env.rows; r++) {
      for (let c = 0; c < env.cols; c++) {
        const x = c * cellSize;
        const y = r * cellSize;
        const type = env.cells[r][c];

        // Base terrain fill
        if (type === 'wall') {
          ctx.fillStyle = '#38332E';
          ctx.fillRect(x, y, cellSize, cellSize);
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(x + 3, y + 3, cellSize - 6, 4);
        } else if (type === 'cliff') {
          ctx.fillStyle = '#FDECEF';
          ctx.fillRect(x, y, cellSize, cellSize);
          // Subtle diagonal hazard stripes
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, cellSize, cellSize);
          ctx.clip();
          ctx.strokeStyle = 'rgba(225, 29, 72, 0.22)';
          ctx.lineWidth = 3;
          for (let k = -cellSize; k < cellSize * 2; k += 11) {
            ctx.beginPath();
            ctx.moveTo(x + k, y);
            ctx.lineTo(x + k - cellSize, y + cellSize);
            ctx.stroke();
          }
          ctx.restore();
        } else if (type === 'mud') {
          ctx.fillStyle = '#EFE3CF';
          ctx.fillRect(x, y, cellSize, cellSize);
        } else if (type === 'goal') {
          ctx.fillStyle = '#D1FAE5';
          ctx.fillRect(x, y, cellSize, cellSize);
        } else if (type === 'gem') {
          ctx.fillStyle = '#FEF3C7';
          ctx.fillRect(x, y, cellSize, cellSize);
        } else {
          ctx.fillStyle = '#FAF8F4';
          ctx.fillRect(x, y, cellSize, cellSize);
        }

        const isWalkable = type !== 'wall' && type !== 'cliff' && type !== 'goal' && type !== 'gem';

        // X-Ray Layer: 4-Way Q Triangles OR State Value Heatmap
        if (isWalkable) {
          const q = agent.getQ(r, c);
          if (layers.qTriangles) {
            const cx = x + cellSize / 2;
            const cy = y + cellSize / 2;
            const tris: [number, [number, number], [number, number]][] = [
              [0, [x, y], [x + cellSize, y]], // Up
              [1, [x + cellSize, y], [x + cellSize, y + cellSize]], // Right
              [2, [x + cellSize, y + cellSize], [x, y + cellSize]], // Down
              [3, [x, y + cellSize], [x, y]], // Left
            ];
            for (const [a, p1, p2] of tris) {
              ctx.fillStyle = qToColor(q[a], 0.56);
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.lineTo(p1[0], p1[1]);
              ctx.lineTo(p2[0], p2[1]);
              ctx.closePath();
              ctx.fill();
            }
            // Faint diagonal dividers
            ctx.strokeStyle = 'rgba(28, 25, 23, 0.08)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + cellSize, y + cellSize);
            ctx.moveTo(x + cellSize, y);
            ctx.lineTo(x, y + cellSize);
            ctx.stroke();
          } else if (layers.heatmap) {
            const v = agent.getStateValue(r, c);
            ctx.fillStyle = qToColor(v, 0.48);
            ctx.fillRect(x, y, cellSize, cellSize);
          }

          // X-Ray Layer: TD-Error Pulse Ripples
          if (layers.ripples) {
            const pulse = agent.tdPulses[agent.idx(r, c)];
            if (Math.abs(pulse) > 0.04) {
              const alpha = Math.min(0.65, Math.abs(pulse) * 0.65);
              ctx.strokeStyle =
                pulse > 0
                  ? `rgba(16, 185, 129, ${alpha.toFixed(2)})`
                  : `rgba(225, 29, 72, ${alpha.toFixed(2)})`;
              ctx.lineWidth = 2.6;
              ctx.strokeRect(x + 3, y + 3, cellSize - 6, cellSize - 6);
            }
          }
        }

        // Special terrain emblems
        const cx = x + cellSize / 2;
        const cy = y + cellSize / 2;

        if (type === 'goal') {
          // Faceted emerald treasure diamond
          const rad = cellSize * 0.24;
          ctx.fillStyle = '#0F766E';
          ctx.beginPath();
          ctx.moveTo(cx, cy - rad - 3);
          ctx.lineTo(cx + rad, cy - 3);
          ctx.lineTo(cx, cy + rad - 3);
          ctx.lineTo(cx - rad, cy - 3);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#34D399';
          ctx.beginPath();
          ctx.moveTo(cx, cy - rad - 3);
          ctx.lineTo(cx + rad * 0.5, cy - 3);
          ctx.lineTo(cx, cy - 3);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#065F46';
          ctx.font = `700 ${compact ? 9 : 10.5}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText('+30', cx, y + cellSize - 5);
        } else if (type === 'gem') {
          const rad = cellSize * 0.2;
          ctx.fillStyle = '#D97706';
          ctx.beginPath();
          ctx.moveTo(cx, cy - rad - 3);
          ctx.lineTo(cx + rad, cy - 3);
          ctx.lineTo(cx, cy + rad - 3);
          ctx.lineTo(cx - rad, cy - 3);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#92400E';
          ctx.font = `700 ${compact ? 9 : 10.5}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText('+12', cx, y + cellSize - 5);
        } else if (type === 'cliff') {
          ctx.fillStyle = '#BE123C';
          ctx.font = `700 ${compact ? 9 : 10.5}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('-100', cx, cy);
          ctx.textBaseline = 'alphabetic';
        } else if (type === 'mud') {
          ctx.fillStyle = '#926239';
          ctx.font = `600 ${compact ? 8.5 : 9.5}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'right';
          ctx.fillText('-4', x + cellSize - 4, y + cellSize - 4);
        } else if (type === 'start') {
          ctx.fillStyle = '#1D4ED8';
          ctx.font = `700 ${compact ? 9 : 10}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'left';
          ctx.fillText('S', x + 5, y + 13);
        }

        // X-Ray Layer: Policy Vector Arrows
        if (isWalkable && layers.arrows) {
          const best = agent.getBestAction(r, c);
          if (best !== null) {
            const d = ACTION_DELTAS[best];
            const len = cellSize * 0.22;
            const sx = cx - d.dc * len * 0.55;
            const sy = cy - d.dr * len * 0.55;
            const ex = cx + d.dc * len;
            const ey = cy + d.dr * len;
            ctx.strokeStyle = 'rgba(28, 25, 23, 0.65)';
            ctx.fillStyle = 'rgba(28, 25, 23, 0.65)';
            ctx.lineWidth = compact ? 1.5 : 1.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            // Arrowhead
            const angle = Math.atan2(ey - sy, ex - sx);
            const head = compact ? 4.2 : 5.2;
            ctx.beginPath();
            ctx.moveTo(ex, ey);
            ctx.lineTo(ex - head * Math.cos(angle - 0.55), ey - head * Math.sin(angle - 0.55));
            ctx.lineTo(ex - head * Math.cos(angle + 0.55), ey - head * Math.sin(angle + 0.55));
            ctx.closePath();
            ctx.fill();
          }
        }

        // Crisp cell border
        ctx.strokeStyle = '#E2DDD2';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, cellSize - 1, cellSize - 1);

        // Hover focus frame
        if (hoveredCell && hoveredCell.r === r && hoveredCell.c === c) {
          ctx.strokeStyle = '#1C1917';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1.5, y + 1.5, cellSize - 3, cellSize - 3);
        }
      }
    }

    // 2. X-Ray Layer: Learned Greedy Optimal Path Ribbon
    if (layers.greedyPath) {
      const greedyPath = agent.getGreedyPath(env);
      if (greedyPath.length >= 2) {
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = compact ? 3.5 : 4.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        greedyPath.forEach((p, idx) => {
          const px = p.c * cellSize + cellSize / 2;
          const py = p.r * cellSize + cellSize / 2;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Live Agent Trail
    if (agent.trail.length >= 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(28, 25, 23, 0.24)';
      ctx.lineWidth = 2;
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

    // 4. Agent Avatar (with Exploration Amber Halo vs Exploitation Teal/Cobalt Halo)
    const ax = agent.agentPos.c * cellSize + cellSize / 2;
    const ay = agent.agentPos.r * cellSize + cellSize / 2;
    const wasExplore = agent.lastTrace?.wasExploration ?? false;
    const avatarR = cellSize * 0.26;

    // Outer status halo
    ctx.beginPath();
    ctx.arc(ax, ay, avatarR + 5, 0, Math.PI * 2);
    ctx.fillStyle = wasExplore ? 'rgba(245, 158, 11, 0.30)' : 'rgba(15, 118, 110, 0.20)';
    ctx.fill();

    // Main body
    ctx.beginPath();
    ctx.arc(ax, ay, avatarR, 0, Math.PI * 2);
    ctx.fillStyle = wasExplore ? '#D97706' : accentColor;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Inner bright eye dot
    ctx.beginPath();
    ctx.arc(ax, ay, avatarR * 0.34, 0, Math.PI * 2);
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
