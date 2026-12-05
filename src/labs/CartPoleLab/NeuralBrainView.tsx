import { Cpu } from 'lucide-react';
import React from 'react';
import { useI18n } from '../../i18n';
import type { CartPoleBrainTelemetry } from '../../rl/cartpoleAgents';

interface NeuralBrainViewProps {
  telemetry: CartPoleBrainTelemetry;
}

function activationColor(val: number): string {
  const clamped = Math.max(-1, Math.min(1, val));
  if (clamped >= 0) {
    const a = 0.14 + clamped * 0.82;
    return `rgba(15, 118, 110, ${a.toFixed(2)})`;
  }
  const a = 0.14 + Math.abs(clamped) * 0.82;
  return `rgba(225, 29, 72, ${a.toFixed(2)})`;
}

export const NeuralBrainView: React.FC<NeuralBrainViewProps> = ({ telemetry }) => {
  const { t } = useI18n();
  const { network, algo, action, actionProbs, rawOutputs, stateValue, entropy } = telemetry;

  const W = 380;
  const H = 228;
  const layerXs = [78, 198, 304];

  const getLayerCoords = (count: number, x: number, padY: number) => {
    if (count === 1) return [{ x, y: H / 2 }];
    const span = H - padY * 2;
    return Array.from({ length: count }, (_, i) => ({
      x,
      y: padY + (i / (count - 1)) * span,
    }));
  };

  const inCoords = getLayerCoords(network.layerSizes[0], layerXs[0], 34);
  const hidCoords = getLayerCoords(network.layerSizes[1], layerXs[1], 16);
  const outCoords = getLayerCoords(network.layerSizes[2], layerXs[2], 66);

  const w0 = network.weights[0]; // [hidden][in]
  const w1 = network.weights[1]; // [out][hidden]
  const actIn = network.activations[0];
  const actHid = network.activations[1];

  // For DQN, normalize Q-values nicely for bar display
  const maxAbsQ = Math.max(1, Math.abs(rawOutputs[0]), Math.abs(rawOutputs[1]));
  const leftBarPct =
    algo === 'policy-gradient'
      ? actionProbs[0] * 100
      : Math.max(8, Math.min(100, 50 + (rawOutputs[0] / (maxAbsQ * 1.4)) * 46));
  const rightBarPct =
    algo === 'policy-gradient'
      ? actionProbs[1] * 100
      : Math.max(8, Math.min(100, 50 + (rawOutputs[1] / (maxAbsQ * 1.4)) * 46));

  return (
    <div className="panel">
      <div className="panel-header">
        <h3 className="panel-title">
          <Cpu size={15} />
          {t.cartpole.brainHeading}
        </h3>
        <span className={`badge ${telemetry.wasExploration ? 'badge-explore' : 'badge-exploit'}`}>
          {action === 0 ? `← ${t.cartpole.actionLeft}` : `${t.cartpole.actionRight} →`}
        </span>
      </div>

      <p className="panel-subtitle" style={{ margin: '0 0 10px' }}>
        {algo === 'policy-gradient' ? t.cartpole.brainSubPG : t.cartpole.brainSubDQN}
      </p>

      <div className="neural-svg-wrap">
        <svg className="neural-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Live Neural Network">
          {/* Layer 0 -> Layer 1 Synapse Weights */}
          {hidCoords.map((hc, hIdx) =>
            inCoords.map((ic, iIdx) => {
              const weight = w0[hIdx][iIdx];
              const mag = Math.min(1, Math.abs(weight) / 1.4);
              if (mag < 0.08) return null;
              return (
                <line
                  key={`w0-${hIdx}-${iIdx}`}
                  x1={ic.x}
                  y1={ic.y}
                  x2={hc.x}
                  y2={hc.y}
                  stroke={weight >= 0 ? '#0F766E' : '#E11D48'}
                  strokeWidth={0.5 + mag * 1.8}
                  opacity={0.12 + mag * 0.52}
                />
              );
            }),
          )}

          {/* Layer 1 -> Layer 2 Synapse Weights */}
          {outCoords.map((oc, oIdx) =>
            hidCoords.map((hc, hIdx) => {
              const weight = w1[oIdx][hIdx];
              const mag = Math.min(1, Math.abs(weight) / 1.4);
              if (mag < 0.08) return null;
              return (
                <line
                  key={`w1-${oIdx}-${hIdx}`}
                  x1={hc.x}
                  y1={hc.y}
                  x2={oc.x}
                  y2={oc.y}
                  stroke={weight >= 0 ? '#0F766E' : '#E11D48'}
                  strokeWidth={0.6 + mag * 2.1}
                  opacity={0.14 + mag * 0.6}
                />
              );
            }),
          )}

          {/* Input Sensor Nodes */}
          {inCoords.map((pt, i) => (
            <g key={`in-${i}`}>
              <text
                x={pt.x - 14}
                y={pt.y + 3.5}
                textAnchor="end"
                fontSize="10"
                fontWeight="600"
                fill="#57534E"
              >
                {t.cartpole.inputNames[i]}
              </text>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={8.5}
                fill={activationColor(actIn[i])}
                stroke="#1C1917"
                strokeWidth="1.3"
              />
            </g>
          ))}

          {/* Hidden Tanh Neurons */}
          {hidCoords.map((pt, hIdx) => (
            <circle
              key={`hid-${hIdx}`}
              cx={pt.x}
              cy={pt.y}
              r={5.8}
              fill={activationColor(actHid[hIdx])}
              stroke="#57534E"
              strokeWidth="1"
            />
          ))}

          {/* Output Action Nodes */}
          {outCoords.map((pt, oIdx) => {
            const isChosen = action === oIdx;
            return (
              <g key={`out-${oIdx}`}>
                {isChosen && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={16}
                    fill={
                      telemetry.wasExploration
                        ? 'rgba(245, 158, 11, 0.22)'
                        : 'rgba(15, 118, 110, 0.2)'
                    }
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={11}
                  fill={isChosen ? (telemetry.wasExploration ? '#D97706' : '#0F766E') : '#FAF8F4'}
                  stroke={isChosen ? '#1C1917' : '#A8A095'}
                  strokeWidth={isChosen ? 1.8 : 1.2}
                />
                <text
                  x={pt.x}
                  y={pt.y + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={isChosen ? '#FFFFFF' : '#57534E'}
                >
                  {oIdx === 0 ? '←' : '→'}
                </text>
                <text
                  x={pt.x + 17}
                  y={pt.y + 3.5}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  fill="#1C1917"
                >
                  {algo === 'policy-gradient'
                    ? `${(actionProbs[oIdx] * 100).toFixed(0)}%`
                    : rawOutputs[oIdx].toFixed(1)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Action Preference / Q-Value Readout Bars */}
      <div className="action-prob-bars">
        <div className="prob-bar-row">
          <div className="prob-bar-top">
            <span>← {t.cartpole.actionLeft}</span>
            <span className="mono">
              {algo === 'policy-gradient'
                ? `${(actionProbs[0] * 100).toFixed(1)}%`
                : `Q = ${rawOutputs[0].toFixed(2)}`}
            </span>
          </div>
          <div className="prob-track">
            <div
              className="prob-fill"
              style={{
                width: `${leftBarPct.toFixed(1)}%`,
                background: action === 0 ? '#0F766E' : '#B8B0A4',
              }}
            />
          </div>
        </div>

        <div className="prob-bar-row">
          <div className="prob-bar-top">
            <span>{t.cartpole.actionRight} →</span>
            <span className="mono">
              {algo === 'policy-gradient'
                ? `${(actionProbs[1] * 100).toFixed(1)}%`
                : `Q = ${rawOutputs[1].toFixed(2)}`}
            </span>
          </div>
          <div className="prob-track">
            <div
              className="prob-fill"
              style={{
                width: `${rightBarPct.toFixed(1)}%`,
                background: action === 1 ? '#1D4ED8' : '#B8B0A4',
              }}
            />
          </div>
        </div>
      </div>

      {/* Internal Network Metrics */}
      <div className="stat-strip" style={{ marginTop: 12 }}>
        <div className="stat-cell">
          <div className="stat-label">{t.cartpole.stateValueLabel}</div>
          <div className="stat-num" style={{ fontSize: 15 }}>
            {stateValue.toFixed(1)}
          </div>
        </div>
        {algo === 'policy-gradient' ? (
          <div className="stat-cell">
            <div className="stat-label">{t.cartpole.entropyLabel}</div>
            <div className="stat-num" style={{ fontSize: 15 }}>
              {entropy.toFixed(2)}
            </div>
          </div>
        ) : (
          <div className="stat-cell">
            <div className="stat-label">ε (Explore)</div>
            <div className="stat-num" style={{ fontSize: 15 }}>
              {telemetry.currentEpsilon.toFixed(2)}
            </div>
          </div>
        )}
      </div>

      {algo === 'dqn' && (
        <div className="replay-meter">
          <div className="prob-bar-top" style={{ fontSize: 11.5, marginBottom: 4 }}>
            <span>{t.cartpole.replayLabel}</span>
            <span className="mono">
              {telemetry.replaySize} / {telemetry.replayCapacity}
            </span>
          </div>
          <div className="prob-track" style={{ height: 6 }}>
            <div
              className="prob-fill"
              style={{
                width: `${(telemetry.replaySize / telemetry.replayCapacity) * 100}%`,
                background: '#1D4ED8',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
