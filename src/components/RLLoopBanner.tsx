import { X } from 'lucide-react';
import React from 'react';
import { useI18n } from '../i18n';

interface RLLoopBannerProps {
  onClose: () => void;
}

export const RLLoopBanner: React.FC<RLLoopBannerProps> = ({ onClose }) => {
  const { t } = useI18n();

  const beats = [
    { step: '01', title: t.loop.state, sub: t.loop.stateSub, accent: '#1d4ed8' },
    { step: '02', title: t.loop.brain, sub: t.loop.brainSub, accent: '#0f766e' },
    { step: '03', title: t.loop.action, sub: t.loop.actionSub, accent: '#b45309' },
    { step: '04', title: t.loop.env, sub: t.loop.envSub, accent: '#57534e' },
    { step: '05', title: t.loop.reward, sub: t.loop.rewardSub, accent: '#be123c' },
  ];

  return (
    <section className="rl-loop-banner" aria-label={t.loop.heading}>
      <div className="rl-loop-top">
        <div>
          <h2 className="rl-loop-title">{t.loop.heading}</h2>
          <p className="rl-loop-desc">{t.loop.description}</p>
        </div>
        <button type="button" className="btn btn-sm btn-ghost" onClick={onClose} aria-label="Close">
          <X size={15} />
        </button>
      </div>

      <div className="rl-loop-flow">
        {beats.map((b) => (
          <div key={b.step} className="rl-loop-node">
            <span className="rl-loop-node-step" style={{ color: b.accent }}>
              STEP {b.step}
            </span>
            <span className="rl-loop-node-title">{b.title}</span>
            <span className="rl-loop-node-sub">{b.sub}</span>
          </div>
        ))}
      </div>

      <div className="rl-loop-legend">
        <span>
          <span className="legend-dot" style={{ background: 'var(--rl-explore-bright)' }} />
          {t.loop.exploreTag}
        </span>
        <span>
          <span className="legend-dot" style={{ background: 'var(--rl-exploit)' }} />
          {t.loop.exploitTag}
        </span>
      </div>
    </section>
  );
};
