import { BookOpen, Globe } from 'lucide-react';
import React from 'react';
import { useI18n } from '../i18n';

export type LabId = 'bandit' | 'gridworld' | 'cartpole';

interface HeaderProps {
  activeLab: LabId;
  onSelectLab: (lab: LabId) => void;
  showLoop: boolean;
  onToggleLoop: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeLab,
  onSelectLab,
  showLoop,
  onToggleLoop,
}) => {
  const { locale, toggleLocale, t } = useI18n();

  const tabs: { id: LabId; num: string; title: string; concept: string }[] = [
    {
      id: 'bandit',
      num: t.app.labs.bandit.num,
      title: t.app.labs.bandit.short,
      concept: t.app.labs.bandit.concept,
    },
    {
      id: 'gridworld',
      num: t.app.labs.gridworld.num,
      title: t.app.labs.gridworld.short,
      concept: t.app.labs.gridworld.concept,
    },
    {
      id: 'cartpole',
      num: t.app.labs.cartpole.num,
      title: t.app.labs.cartpole.short,
      concept: t.app.labs.cartpole.concept,
    },
  ];

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M2.5 12C5.1 7.6 8.3 5.5 12 5.5C15.7 5.5 18.9 7.6 21.5 12C18.9 16.4 15.7 18.5 12 18.5C8.3 18.5 5.1 16.4 2.5 12Z"
                stroke="#FAF8F4"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="12" r="3.3" fill="#10B981" />
              <circle cx="13.1" cy="10.9" r="1.1" fill="#FAF8F4" />
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-name">{t.app.title}</span>
            <span className="brand-sub">{t.app.subtitle}</span>
          </div>
        </div>

        <nav className="lab-nav" aria-label="RL Labs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              type="button"
              className={`lab-tab ${activeLab === tab.id ? 'active' : ''}`}
              onClick={() => onSelectLab(tab.id)}
            >
              <span className="lab-tab-num">{tab.num}</span>
              <span>{tab.title}</span>
              <span className="lab-tab-concept">· {tab.concept}</span>
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <button
            id="btn-toggle-loop"
            type="button"
            className={`btn btn-sm ${showLoop ? 'btn-primary' : ''}`}
            onClick={onToggleLoop}
          >
            <BookOpen size={14} />
            <span>{t.app.loopToggle}</span>
          </button>

          <button
            id="btn-toggle-locale"
            type="button"
            className="btn btn-sm"
            onClick={toggleLocale}
            title="Switch Language / 切换语言"
          >
            <Globe size={14} />
            <span className="mono">{locale === 'zh' ? 'EN' : '中文'}</span>
          </button>

          <a
            className="btn btn-sm btn-ghost"
            href="https://github.com/b1ack5tar/WatchRL"
            target="_blank"
            rel="noreferrer"
            aria-label="WatchRL GitHub Repository"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.59.23 2.76.11 3.05.74.8 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
            </svg>
          </a>
        </div>
      </div>
    </header>
  );
};
