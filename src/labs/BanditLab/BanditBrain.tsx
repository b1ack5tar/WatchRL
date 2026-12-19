import { Brain } from 'lucide-react';
import React from 'react';
import { useI18n } from '../../i18n';
import type { BanditAgent, BanditAlgo, BanditParams } from '../../rl/bandit';

interface BanditBrainProps {
  algo: BanditAlgo;
  agent: BanditAgent;
  params: BanditParams;
}

export const BanditBrain: React.FC<BanditBrainProps> = ({ algo, agent, params }) => {
  const { t } = useI18n();
  const trace = agent.lastTrace;

  return (
    <div className="panel">
      <div className="panel-header">
        <h3 className="panel-title">
          <Brain size={15} />
          {t.bandit.brainHeading}
        </h3>
        {trace && (
          <span className={`badge ${trace.wasExploration ? 'badge-explore' : 'badge-exploit'}`}>
            {trace.wasExploration ? t.bandit.decisionExplored : t.bandit.decisionExploited}
          </span>
        )}
      </div>

      <p className="panel-subtitle" style={{ margin: '0 0 12px' }}>
        {t.bandit.algoTaglines[algo]}
      </p>

      {!trace ? (
        <div className="formula-terminal" style={{ color: '#64748b' }}>
          {t.bandit.decisionIdle}
        </div>
      ) : (
        <div className="formula-terminal">
          {algo === 'epsilon-greedy' && (
            <>
              <div>
                u = <span className="formula-token tok-td">{(trace.randDraw ?? 0).toFixed(3)}</span>{' '}
                {trace.wasExploration ? '<' : '≥'} ε ={' '}
                <span className="formula-token tok-old">{params.epsilon.toFixed(2)}</span>
              </div>
              <div>
                ⇒ Arm{' '}
                <span className="formula-token tok-next">#{trace.selectedArm + 1}</span> · Reward{' '}
                <span
                  className={`formula-token ${trace.reward > 0 ? 'tok-reward' : 'tok-reward-neg'}`}
                >
                  +{trace.reward}
                </span>
              </div>
              <div style={{ color: '#94a3b8', fontSize: 11, marginTop: 4 }}>
                Q(#{trace.selectedArm + 1}) → {agent.arms[trace.selectedArm].estimate.toFixed(3)} (N=
                {agent.arms[trace.selectedArm].pulls})
              </div>
            </>
          )}

          {algo === 'ucb1' && (
            <>
              <div style={{ color: '#94a3b8', fontSize: 11 }}>
                Aₜ = argmax [ Q(a) + c·√(ln t / N(a)) ]
              </div>
              <div>
                Arm <span className="formula-token tok-next">#{trace.selectedArm + 1}</span>:{' '}
                <span className="formula-token tok-reward">
                  {agent.arms[trace.selectedArm].estimate.toFixed(2)}
                </span>{' '}
                +{' '}
                <span className="formula-token tok-td">
                  {agent.arms[trace.selectedArm].ucbBonus.toFixed(2)}
                </span>{' '}
                · r ={' '}
                <span
                  className={`formula-token ${trace.reward > 0 ? 'tok-reward' : 'tok-reward-neg'}`}
                >
                  +{trace.reward}
                </span>
              </div>
              <div style={{ color: '#94a3b8', fontSize: 11, marginTop: 4 }}>
                t = {trace.step} · c = {params.ucbC.toFixed(2)} · Regret ={' '}
                {trace.cumulativeRegret.toFixed(2)}
              </div>
            </>
          )}

          {algo === 'thompson' && (
            <>
              <div style={{ color: '#94a3b8', fontSize: 11 }}>
                θₐ ~ Beta(αₐ, βₐ) ⇒ argmax θₐ
              </div>
              <div>
                Winner <span className="formula-token tok-next">#{trace.selectedArm + 1}</span>: θ ={' '}
                <span className="formula-token tok-td">
                  {(trace.thompsonSamples?.[trace.selectedArm] ?? 0).toFixed(3)}
                </span>{' '}
                · r ={' '}
                <span
                  className={`formula-token ${trace.reward > 0 ? 'tok-reward' : 'tok-reward-neg'}`}
                >
                  +{trace.reward}
                </span>
              </div>
              <div style={{ color: '#94a3b8', fontSize: 11, marginTop: 4 }}>
                Posterior Beta(α={agent.arms[trace.selectedArm].alpha.toFixed(0)}, β=
                {agent.arms[trace.selectedArm].beta.toFixed(0)})
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
