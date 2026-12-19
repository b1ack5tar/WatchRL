import { Calculator, Crosshair } from 'lucide-react';
import React from 'react';
import { useI18n } from '../../i18n';
import { ACTION_DELTAS, type GridAgent, type GridCoord } from '../../rl/gridworld';

interface BellmanInspectorProps {
  agent: GridAgent;
  hoveredCell: GridCoord | null;
}

export const BellmanInspector: React.FC<BellmanInspectorProps> = ({ agent, hoveredCell }) => {
  const { t } = useI18n();
  const trace = agent.lastTrace;
  const inspected = hoveredCell ?? trace?.state ?? null;
  const inspectedQ = inspected ? agent.getQ(inspected.r, inspected.c) : null;
  const inspectedBest = inspected ? agent.getBestAction(inspected.r, inspected.c) : null;

  return (
    <div className="panel">
      <div className="panel-header">
        <h3 className="panel-title">
          <Calculator size={15} />
          {t.gridworld.bellmanHeading}
        </h3>
        {trace && (
          <span className={`badge ${trace.wasExploration ? 'badge-explore' : 'badge-exploit'}`}>
            {trace.wasExploration ? t.gridworld.exploreBadge : t.gridworld.exploitBadge}
          </span>
        )}
      </div>

      {!trace ? (
        <div className="formula-terminal" style={{ color: '#64748b' }}>
          {t.gridworld.bellmanIdle}
        </div>
      ) : (
        <div className="formula-terminal">
          <div style={{ marginBottom: 4, color: '#94a3b8', fontSize: 11 }}>
            s=({trace.state.r},{trace.state.c}) · a={ACTION_DELTAS[trace.action].symbol} → s′=(
            {trace.nextState.r},{trace.nextState.c})
            {trace.slipped && (
              <span className="badge badge-danger" style={{ marginLeft: 6 }}>
                {t.gridworld.slippedBadge}
              </span>
            )}
          </div>

          <div style={{ fontSize: 11, color: '#cbd5e1', marginBottom: 6 }}>
            {trace.algo === 'q-learning'
              ? 'Q(s,a) ← Q + α·[ r + γ·max Q(s′,a′) − Q ]'
              : 'Q(s,a) ← Q + α·[ r + γ·Q(s′,a′) − Q ]'}
          </div>

          <div>
            <span className="formula-token tok-old">{trace.oldQ.toFixed(2)}</span> +{' '}
            {trace.alpha.toFixed(2)}·[{' '}
            <span className={`formula-token ${trace.reward >= 0 ? 'tok-reward' : 'tok-reward-neg'}`}>
              {trace.reward >= 0 ? `+${trace.reward}` : trace.reward}
            </span>{' '}
            + {trace.gamma.toFixed(2)}·
            <span className="formula-token tok-next">{trace.nextValue.toFixed(2)}</span> −{' '}
            {trace.oldQ.toFixed(2)} ]
          </div>

          <div
            style={{
              marginTop: 8,
              paddingTop: 7,
              borderTop: '1px dashed rgba(255,255,255,0.12)',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 6,
            }}
          >
            <span style={{ color: '#94a3b8' }}>
              {t.gridworld.tdErrorLabel}:{' '}
              <span className="formula-token tok-td">
                {trace.tdError >= 0 ? '+' : ''}
                {trace.tdError.toFixed(2)}
              </span>
            </span>
            <span style={{ color: '#94a3b8' }}>
              {t.gridworld.newQLabel}:{' '}
              <strong style={{ color: '#f8fafc' }}>{trace.newQ.toFixed(2)}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Hovered / Active Cell 4-Way Q-Value Compass */}
      <div style={{ marginTop: 15, paddingTop: 13, borderTop: '1px solid var(--border-subtle)' }}>
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <span className="panel-title" style={{ fontSize: 12 }}>
            <Crosshair size={13} />
            {t.gridworld.cellInspector}
          </span>
          {inspected && (
            <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
              ({inspected.r}, {inspected.c})
            </span>
          )}
        </div>

        {inspectedQ ? (
          <div className="cell-q-diamond">
            <div />
            <div className={`q-dir-box ${inspectedBest === 0 ? 'best' : ''}`}>
              <span>↑</span>
              <span>{inspectedQ[0].toFixed(2)}</span>
            </div>
            <div />

            <div className={`q-dir-box ${inspectedBest === 3 ? 'best' : ''}`}>
              <span>←</span>
              <span>{inspectedQ[3].toFixed(2)}</span>
            </div>
            <div className="q-dir-center">
              <span style={{ fontSize: 9.5, color: 'var(--ink-muted)' }}>V(s)</span>
              <span>{Math.max(...inspectedQ).toFixed(1)}</span>
            </div>
            <div className={`q-dir-box ${inspectedBest === 1 ? 'best' : ''}`}>
              <span>→</span>
              <span>{inspectedQ[1].toFixed(2)}</span>
            </div>

            <div />
            <div className={`q-dir-box ${inspectedBest === 2 ? 'best' : ''}`}>
              <span>↓</span>
              <span>{inspectedQ[2].toFixed(2)}</span>
            </div>
            <div />
          </div>
        ) : (
          <p className="panel-subtitle" style={{ margin: '6px 0 0' }}>
            {t.gridworld.hoverPrompt}
          </p>
        )}
      </div>
    </div>
  );
};
