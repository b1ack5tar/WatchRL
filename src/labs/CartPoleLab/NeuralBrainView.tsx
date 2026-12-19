import { Cpu } from 'lucide-react';
import React from 'react';
import { useI18n } from '../../i18n';
import type { CartPoleBrainTelemetry } from '../../rl/cartpoleAgents';

interface NeuralBrainViewProps {
  telemetry: CartPoleBrainTelemetry;
}

function neuronFill(val: number): string {
  const c = Math.max(-1, Math.min(1, val));
  if (c >= 0) {
    return `rgba(52, 211, 153, ${(0.18 + c * 0.82).toFixed(2)})`;
  }
  return `rgba(251, 113, 133, ${(0.18 + Math.abs(c) * 0.82).toFixed(2)})`;
}

function bezierEdge(x1: number, y1: number, x2: number, y2: number): string {
  const midX = (x1 + x2) / 2;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} C${midX.toFixed(1)},${y1.toFixed(1)} ${midX.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

export const NeuralBrainView: React.FC<NeuralBrainViewProps> = ({ telemetry }) => {
  const { t } = useI18n();
  const { network, algo, action, actionProbs, rawOutputs, stateValue, entropy } = telemetry;

  const W = 396;
  const H = 236;
  const layerXs = [94, 208, 314];

  const getLayerCoords = (count: number, x: number, padY: number) => {
    if (count === 1) return [{ x, y: H / 2 }];
    const span = H - padY * 2;
    return Array.from({ length: count }, (_, i) => ({
      x,
      y: padY + (i / (count - 1)) * span,
    }));
  };

  const inCoords = getLayerCoords(network.layerSizes[0], layerXs[0], 36);
  const hidCoords = getLayerCoords(network.layerSizes[1], layerXs[1], 16);
  const outCoords = getLayerCoords(network.layerSizes[2], layerXs[2], 68);

  const w0 = network.weights[0];
  const w1 = network.weights[1];
  const actIn = network.activations[0];
  const actHid = network.activations[1];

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
    <div className="panel" style={{ padding: 14 }}>
      <div className="panel-header" style={{ marginBottom: 10, padding: '2px 4px 0' }}>
        <h3 className="panel-title">
          <Cpu size={15} />
          {t.cartpole.brainHeading}
        </h3>
        <span className={`badge ${telemetry.wasExploration ? 'badge-explore' : 'badge-exploit'}`}>
          {action === 0 ? `← ${t.cartpole.actionLeft}` : `${t.cartpole.actionRight} →`}
        </span>
      </div>

      {/* Unified Deep Optical Neural Oscilloscope */}
      <div className="optical-viewport">
        <div className="optical-viewport-bar" style={{ padding: '8px 12px' }}>
          <span className="optical-label" style={{ fontSize: 10 }}>
            {algo === 'policy-gradient' ? 'MLP 4 → 12 → 2 · SOFTMAX' : 'DQN 4 → 16 → 2 · LINEAR Q'}
          </span>
          <span className="mono" style={{ fontSize: 10, color: '#64748b' }}>
            {t.cartpole.synapseLegend}
          </span>
        </div>

        <div className="neural-svg-wrap">
          <svg className="neural-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Live Neural Network">
            {/* Layer 0 -> Layer 1 Smooth Cubic Bézier Synapses */}
            {hidCoords.map((hc, hIdx) =>
              inCoords.map((ic, iIdx) => {
                const weight = w0[hIdx][iIdx];
                const mag = Math.min(1, Math.abs(weight) / 1.4);
                if (mag < 0.08) return null;
                return (
                  <path
                    key={`w0-${hIdx}-${iIdx}`}
                    d={bezierEdge(ic.x + 8, ic.y, hc.x - 6, hc.y)}
                    fill="none"
                    stroke={weight >= 0 ? '#34D399' : '#FB7185'}
                    strokeWidth={0.55 + mag * 1.75}
                    opacity={0.14 + mag * 0.56}
                  />
                );
              }),
            )}

            {/* Layer 1 -> Layer 2 Smooth Cubic Bézier Synapses */}
            {outCoords.map((oc, oIdx) =>
              hidCoords.map((hc, hIdx) => {
                const weight = w1[oIdx][hIdx];
                const mag = Math.min(1, Math.abs(weight) / 1.4);
                if (mag < 0.08) return null;
                return (
                  <path
                    key={`w1-${oIdx}-${hIdx}`}
                    d={bezierEdge(hc.x + 6, hc.y, oc.x - 11, oc.y)}
                    fill="none"
                    stroke={weight >= 0 ? '#34D399' : '#FB7185'}
                    strokeWidth={0.6 + mag * 2.1}
                    opacity={0.16 + mag * 0.65}
                  />
                );
              }),
            )}

            {/* Input Sensor Nodes */}
            {inCoords.map((pt, i) => {
              const v = actIn[i];
              const glow = Math.min(0.45, Math.abs(v) * 0.45);
              return (
                <g key={`in-${i}`}>
                  <text
                    x={pt.x - 18}
                    y={pt.y + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fontWeight="600"
                    fill="#CBD5E1"
                  >
                    {t.cartpole.inputNames[i]}
                  </text>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={13}
                    fill={v >= 0 ? `rgba(52,211,153,${glow.toFixed(2)})` : `rgba(251,113,133,${glow.toFixed(2)})`}
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={8}
                    fill={neuronFill(v)}
                    stroke="#F8FAFC"
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}

            {/* Hidden Tanh Neurons */}
            {hidCoords.map((pt, hIdx) => {
              const v = actHid[hIdx];
              const glow = Math.min(0.4, Math.abs(v) * 0.4);
              return (
                <g key={`hid-${hIdx}`}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={9.5}
                    fill={v >= 0 ? `rgba(52,211,153,${glow.toFixed(2)})` : `rgba(251,113,133,${glow.toFixed(2)})`}
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={5.4}
                    fill={neuronFill(v)}
                    stroke="rgba(248,250,252,0.55)"
                    strokeWidth="1"
                  />
                </g>
              );
            })}

            {/* Output Action Nodes */}
            {outCoords.map((pt, oIdx) => {
              const isChosen = action === oIdx;
              const chosenColor = telemetry.wasExploration
                ? '#FBBF24'
                : oIdx === 0
                  ? '#34D399'
                  : '#38BDF8';
              return (
                <g key={`out-${oIdx}`}>
                  {isChosen && (
                    <circle cx={pt.x} cy={pt.y} r={19} fill={chosenColor} opacity="0.22" />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={11.5}
                    fill={isChosen ? chosenColor : '#1A2230'}
                    stroke={isChosen ? '#F8FAFC' : '#475569'}
                    strokeWidth={isChosen ? 1.8 : 1.2}
                  />
                  <text
                    x={pt.x}
                    y={pt.y + 4}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="700"
                    fill={isChosen ? '#0E1218' : '#94A3B8'}
                  >
                    {oIdx === 0 ? '←' : '→'}
                  </text>
                  <text
                    x={pt.x + 18}
                    y={pt.y + 3.5}
                    fontSize="10.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    fill={isChosen ? '#F8FAFC' : '#94A3B8'}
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

        {/* Integrated Action Probability / Q-Value Bars */}
        <div className="action-prob-bars">
          <div className="prob-bar-row">
            <div className="prob-bar-top">
              <span>← {t.cartpole.actionLeft}</span>
              <span className="mono" style={{ color: action === 0 ? '#34D399' : '#94A3B8' }}>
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
                  background: action === 0 ? '#34D399' : '#475569',
                }}
              />
            </div>
          </div>

          <div className="prob-bar-row">
            <div className="prob-bar-top">
              <span>{t.cartpole.actionRight} →</span>
              <span className="mono" style={{ color: action === 1 ? '#38BDF8' : '#94A3B8' }}>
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
                  background: action === 1 ? '#38BDF8' : '#475569',
                }}
              />
            </div>
          </div>
        </div>

        {/* Integrated Neural Footer Telemetry */}
        <div className="brain-footer-stats">
          <div className="brain-stat-cell">
            <div className="brain-stat-label">{t.cartpole.stateValueLabel}</div>
            <div className="brain-stat-val">{stateValue.toFixed(1)}</div>
          </div>
          {algo === 'policy-gradient' ? (
            <div className="brain-stat-cell">
              <div className="brain-stat-label">{t.cartpole.entropyLabel}</div>
              <div className="brain-stat-val">{entropy.toFixed(2)}</div>
            </div>
          ) : (
            <div className="brain-stat-cell">
              <div className="brain-stat-label">ε (Explore)</div>
              <div className="brain-stat-val">{telemetry.currentEpsilon.toFixed(2)}</div>
            </div>
          )}
        </div>

        {algo === 'dqn' && (
          <div className="replay-meter">
            <div className="prob-bar-top" style={{ fontSize: 11, marginBottom: 4 }}>
              <span style={{ color: '#94A3B8' }}>{t.cartpole.replayLabel}</span>
              <span className="mono" style={{ color: '#38BDF8' }}>
                {telemetry.replaySize} / {telemetry.replayCapacity}
              </span>
            </div>
            <div className="prob-track" style={{ height: 5 }}>
              <div
                className="prob-fill"
                style={{
                  width: `${(telemetry.replaySize / telemetry.replayCapacity) * 100}%`,
                  background: '#38BDF8',
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
