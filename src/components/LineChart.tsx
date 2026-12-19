import React, { useId, useState } from 'react';

export interface ChartSeries {
  id: string;
  label: string;
  color: string;
  points: { x: number; y: number }[];
  dashed?: boolean;
  opacity?: number;
  strokeWidth?: number;
  areaFill?: boolean;
}

interface LineChartProps {
  title: string;
  series: ChartSeries[];
  yMin?: number;
  yMax?: number;
  referenceLine?: { y: number; label: string; color?: string };
  formatY?: (v: number) => string;
  emptyText?: string;
}

export const LineChart: React.FC<LineChartProps> = ({
  title,
  series,
  yMin: forcedYMin,
  yMax: forcedYMax,
  referenceLine,
  formatY = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1)),
  emptyText = 'Waiting for telemetry…',
}) => {
  const uid = useId().replace(/:/g, '');
  const [hoverXRatio, setHoverXRatio] = useState<number | null>(null);

  const width = 600;
  const height = 196;
  const pad = { top: 18, right: 18, bottom: 26, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allPoints = series.flatMap((s) => s.points);
  const hasData = allPoints.length > 0;

  let xMin = 0;
  let xMax = 10;
  let yMin = forcedYMin ?? 0;
  let yMax = forcedYMax ?? 10;

  if (hasData) {
    xMin = Math.min(...allPoints.map((p) => p.x));
    xMax = Math.max(...allPoints.map((p) => p.x), xMin + 1);

    const dataYMin = Math.min(...allPoints.map((p) => p.y));
    const dataYMax = Math.max(...allPoints.map((p) => p.y));
    yMin = forcedYMin !== undefined ? forcedYMin : dataYMin;
    yMax = forcedYMax !== undefined ? forcedYMax : dataYMax;
    if (referenceLine) {
      yMin = Math.min(yMin, referenceLine.y);
      yMax = Math.max(yMax, referenceLine.y);
    }
    if (Math.abs(yMax - yMin) < 1e-6) {
      yMin -= 1;
      yMax += 1;
    } else if (forcedYMax === undefined) {
      const margin = (yMax - yMin) * 0.12;
      yMax += margin;
      if (forcedYMin === undefined) yMin -= margin * 0.5;
    }
  }

  const mapX = (x: number) => pad.left + ((x - xMin) / Math.max(1e-6, xMax - xMin)) * plotW;
  const mapY = (y: number) => pad.top + plotH - ((y - yMin) / Math.max(1e-6, yMax - yMin)) * plotH;

  const yTicks = [0, 0.33, 0.67, 1].map((t) => yMin + t * (yMax - yMin));
  const xTicks = hasData ? [xMin, Math.round((xMin + xMax) / 2), xMax] : [0, 5, 10];

  // Compute nearest points at hovered X for interactive crosshair readout
  const hoveredData =
    hasData && hoverXRatio !== null
      ? (() => {
          const targetX = xMin + hoverXRatio * (xMax - xMin);
          const entries = series
            .filter((s) => s.points.length > 0)
            .map((s) => {
              let best = s.points[0];
              let bestDist = Math.abs(best.x - targetX);
              for (let i = 1; i < s.points.length; i++) {
                const dist = Math.abs(s.points[i].x - targetX);
                if (dist < bestDist) {
                  best = s.points[i];
                  bestDist = dist;
                }
              }
              return { series: s, point: best };
            });
          const anchorX = entries[0]?.point.x ?? targetX;
          return { anchorX, entries };
        })()
      : null;

  return (
    <div className="chart-box">
      <div className="chart-header">
        <span className="chart-title">{title}</span>
        <div className="chart-legend">
          {series.map((s) => {
            const latest = s.points.length > 0 ? s.points[s.points.length - 1].y : null;
            return (
              <span key={s.id} className="chart-legend-item">
                <span
                  className="chart-swatch"
                  style={{
                    background: s.color,
                    opacity: s.opacity ?? 1,
                  }}
                />
                <span>{s.label}</span>
                {latest !== null && (
                  <span className="mono" style={{ fontSize: 11, color: 'var(--ink-primary)', fontWeight: 600 }}>
                    {formatY(latest)}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      </div>

      <div className="chart-scope-wrap">
        <svg
          className="chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={title}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const svgX = ((e.clientX - rect.left) / rect.width) * width;
            const ratio = Math.max(0, Math.min(1, (svgX - pad.left) / plotW));
            setHoverXRatio(ratio);
          }}
          onMouseLeave={() => setHoverXRatio(null)}
        >
          <defs>
            {series.map((s) => (
              <linearGradient
                key={s.id}
                id={`grad-${uid}-${s.id}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={s.color} stopOpacity="0.24" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0.0" />
              </linearGradient>
            ))}
          </defs>

          {/* Subtle horizontal grid */}
          {yTicks.map((val, idx) => {
            const py = mapY(val);
            return (
              <g key={idx}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={py}
                  y2={py}
                  stroke="rgba(148, 163, 184, 0.12)"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={py + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#64748B"
                >
                  {formatY(val)}
                </text>
              </g>
            );
          })}

          {/* Zero baseline if within range */}
          {yMin < 0 && yMax > 0 && (
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={mapY(0)}
              y2={mapY(0)}
              stroke="rgba(148, 163, 184, 0.28)"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          )}

          {/* Optional milestone reference line */}
          {referenceLine && referenceLine.y >= yMin && referenceLine.y <= yMax && (
            <g>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={mapY(referenceLine.y)}
                y2={mapY(referenceLine.y)}
                stroke={referenceLine.color ?? '#34D399'}
                strokeDasharray="4 4"
                strokeWidth="1.2"
                opacity="0.7"
              />
              <text
                x={width - pad.right - 4}
                y={mapY(referenceLine.y) - 5}
                textAnchor="end"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
                fill={referenceLine.color ?? '#34D399'}
              >
                {referenceLine.label}
              </text>
            </g>
          )}

          {/* X-axis ticks */}
          {xTicks.map((val, idx) => (
            <text
              key={idx}
              x={mapX(val)}
              y={height - 7}
              textAnchor={idx === 0 ? 'start' : idx === xTicks.length - 1 ? 'end' : 'middle'}
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              fill="#64748B"
            >
              {Math.round(val)}
            </text>
          ))}

          {/* Series Area + Glow Stroke */}
          {hasData ? (
            series.map((s) => {
              if (s.points.length === 0) return null;
              const lineD = s.points
                .map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`)
                .join(' ');
              const first = s.points[0];
              const last = s.points[s.points.length - 1];
              const baselineY = pad.top + plotH;
              const areaD = `${lineD} L${mapX(last.x).toFixed(1)},${baselineY.toFixed(1)} L${mapX(first.x).toFixed(1)},${baselineY.toFixed(1)} Z`;

              return (
                <g key={s.id} opacity={s.opacity ?? 1}>
                  {s.areaFill !== false && (s.opacity ?? 1) >= 0.7 && (
                    <path d={areaD} fill={`url(#grad-${uid}-${s.id})`} />
                  )}
                  <path
                    d={lineD}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.strokeWidth ?? 2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={s.dashed ? '5 4' : undefined}
                  />
                  {/* Luminous endpoint halo */}
                  <circle cx={mapX(last.x)} cy={mapY(last.y)} r="6" fill={s.color} opacity="0.22" />
                  <circle
                    cx={mapX(last.x)}
                    cy={mapY(last.y)}
                    r="3.1"
                    fill={s.color}
                    stroke="#0E1218"
                    strokeWidth="1.2"
                  />
                </g>
              );
            })
          ) : (
            <text
              x={width / 2}
              y={height / 2}
              textAnchor="middle"
              fontSize="12"
              fontFamily="JetBrains Mono, monospace"
              fill="#64748B"
            >
              {emptyText}
            </text>
          )}

          {/* Interactive Hover Crosshair & Floating Telemetry Tooltip */}
          {hoveredData && (
            <g pointerEvents="none">
              <line
                x1={mapX(hoveredData.anchorX)}
                x2={mapX(hoveredData.anchorX)}
                y1={pad.top}
                y2={pad.top + plotH}
                stroke="rgba(241, 245, 249, 0.35)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              {hoveredData.entries.map(({ series: s, point }) => (
                <circle
                  key={s.id}
                  cx={mapX(point.x)}
                  cy={mapY(point.y)}
                  r="4"
                  fill={s.color}
                  stroke="#0E1218"
                  strokeWidth="1.6"
                />
              ))}
              {(() => {
                const cx = mapX(hoveredData.anchorX);
                const boxW = 148;
                const boxH = 22 + hoveredData.entries.length * 16;
                const boxX = cx + 12 + boxW > width - 8 ? cx - boxW - 12 : cx + 12;
                const boxY = pad.top + 4;
                return (
                  <g>
                    <rect
                      x={boxX}
                      y={boxY}
                      width={boxW}
                      height={boxH}
                      rx="7"
                      fill="rgba(14, 18, 24, 0.94)"
                      stroke="rgba(255, 255, 255, 0.14)"
                      strokeWidth="1"
                    />
                    <text
                      x={boxX + 9}
                      y={boxY + 14}
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                      fill="#94A3B8"
                    >
                      #{Math.round(hoveredData.anchorX)}
                    </text>
                    {hoveredData.entries.map(({ series: s, point }, idx) => (
                      <g key={s.id}>
                        <circle cx={boxX + 12} cy={boxY + 27 + idx * 16} r="3" fill={s.color} />
                        <text
                          x={boxX + 20}
                          y={boxY + 30 + idx * 16}
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                          fill="#E2E8F0"
                        >
                          {s.label.slice(0, 11)}
                        </text>
                        <text
                          x={boxX + boxW - 9}
                          y={boxY + 30 + idx * 16}
                          textAnchor="end"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                          fill="#FFFFFF"
                        >
                          {formatY(point.y)}
                        </text>
                      </g>
                    ))}
                  </g>
                );
              })()}
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
