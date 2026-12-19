import { X } from 'lucide-react';
import React from 'react';
import { useI18n } from '../i18n';

interface RLLoopBannerProps {
  onClose: () => void;
}

export const RLLoopBanner: React.FC<RLLoopBannerProps> = ({ onClose }) => {
  const { t } = useI18n();

  const beats = [
    { step: '01', title: t.loop.state, sub: t.loop.stateSub, accent: '#38BDF8' },
    { step: '02', title: t.loop.brain, sub: t.loop.brainSub, accent: '#34D399' },
    { step: '03', title: t.loop.action, sub: t.loop.actionSub, accent: '#FBBF24' },
    { step: '04', title: t.loop.env, sub: t.loop.envSub, accent: '#94A3B8' },
    { step: '05', title: t.loop.reward, sub: t.loop.rewardSub, accent: '#FB7185' },
  ];

  return (
    <section className="rl-loop-banner" aria-label={t.loop.heading}>
      <div className="rl-loop-top">
        <div>
          <h2 className="rl-loop-title">{t.loop.heading}</h2>
          <p className="rl-loop-desc">{t.loop.description}</p>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          style={{
            background: 'rgba(255,255,255,0.06)',
            borderColor: 'rgba(255,255,255,0.12)',
            color: '#cbd5e1',
            boxShadow: 'none',
          }}
          onClick={onClose}
          aria-label="Close"
        >
          <X size={14} />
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
          <span className="legend-dot" style={{ background: '#FBBF24' }} />
          {t.loop.exploreTag}
        </span>
        <span>
          <span className="legend-dot" style={{ background: '#34D399' }} />
          {t.loop.exploitTag}
        </span>
      </div>
    </section>
  );
};
