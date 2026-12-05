import React from 'react';

export interface ChartSeries {
  id: string;
  label: string;
  color: string;
  points: { x: number; y: number }[];
  dashed?: boolean;
  opacity?: number;
  strokeWidth?: number;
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
  emptyText = 'Waiting for data…',
}) => {
  const width = 560;
  const height = 185;
  const pad = { top: 16, right: 16, bottom: 24, left: 46 };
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
      const margin = (yMax - yMin) * 0.1;
      yMax += margin;
      if (forcedYMin === undefined) yMin -= margin * 0.5;
    }
  }

  const mapX = (x: number) => pad.left + ((x - xMin) / Math.max(1e-6, xMax - xMin)) * plotW;
  const mapY = (y: number) => pad.top + plotH - ((y - yMin) / Math.max(1e-6, yMax - yMin)) * plotH;

  const yTicks = [0, 0.5, 1].map((t) => yMin + t * (yMax - yMin));
  const xTicks = hasData ? [xMin, Math.round((xMin + xMax) / 2), xMax] : [0, 5, 10];

  return (
    <div className="chart-box">
      <div className="chart-header">
        <span className="chart-title">{title}</span>
        <div className="chart-legend">
          {series.map((s) => (
            <span key={s.id} className="chart-legend-item">
              <span
                className="chart-swatch"
                style={{
                  background: s.color,
                  opacity: s.opacity ?? 1,
                }}
              />
              <span>{s.label}</span>
            </span>
          ))}
        </div>
      </div>

      <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
        {/* Horizontal grid lines */}
        {yTicks.map((val, idx) => {
          const py = mapY(val);
          return (
            <g key={idx}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={py}
                y2={py}
                stroke="#E5E0D5"
                strokeWidth="1"
              />
              <text
                x={pad.left - 7}
                y={py + 3.5}
                textAnchor="end"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fill="#8A8277"
              >
                {formatY(val)}
              </text>
            </g>
          );
        })}

        {/* Zero line if visible */}
        {yMin < 0 && yMax > 0 && (
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={mapY(0)}
            y2={mapY(0)}
            stroke="#C7BFB2"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        )}

        {/* Optional target reference line */}
        {referenceLine && referenceLine.y >= yMin && referenceLine.y <= yMax && (
          <g>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={mapY(referenceLine.y)}
              y2={mapY(referenceLine.y)}
              stroke={referenceLine.color ?? '#0F766E'}
              strokeDasharray="4 4"
              strokeWidth="1.2"
              opacity="0.7"
            />
            <text
              x={width - pad.right - 4}
              y={mapY(referenceLine.y) - 5}
              textAnchor="end"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              fill={referenceLine.color ?? '#0F766E'}
            >
              {referenceLine.label}
            </text>
          </g>
        )}

        {/* X ticks */}
        {xTicks.map((val, idx) => (
          <text
            key={idx}
            x={mapX(val)}
            y={height - 6}
            textAnchor={idx === 0 ? 'start' : idx === xTicks.length - 1 ? 'end' : 'middle'}
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
            fill="#8A8277"
          >
            {Math.round(val)}
          </text>
        ))}

        {/* Data lines */}
        {hasData ? (
          series.map((s) => {
            if (s.points.length === 0) return null;
            const d = s.points
              .map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`)
              .join(' ');
            const last = s.points[s.points.length - 1];
            return (
              <g key={s.id} opacity={s.opacity ?? 1}>
                <path
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.strokeWidth ?? 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={s.dashed ? '5 4' : undefined}
                />
                <circle cx={mapX(last.x)} cy={mapY(last.y)} r="3.2" fill={s.color} />
              </g>
            );
          })
        ) : (
          <text
            x={width / 2}
            y={height / 2}
            textAnchor="middle"
            fontSize="12"
            fill="#8A8277"
          >
            {emptyText}
          </text>
        )}
      </svg>
    </div>
  );
};
