import React, { useState } from 'react';
import { Header, type LabId } from './components/Header';
import { RLLoopBanner } from './components/RLLoopBanner';
import { I18nProvider } from './i18n';
import { BanditLab } from './labs/BanditLab/BanditLab';
import { CartPoleLab } from './labs/CartPoleLab/CartPoleLab';
import { GridWorldLab } from './labs/GridWorldLab/GridWorldLab';

const WatchRLShell: React.FC = () => {
  const [activeLab, setActiveLab] = useState<LabId>('bandit');
  const [showLoop, setShowLoop] = useState(false);

  return (
    <div className="app-shell">
      <Header
        activeLab={activeLab}
        onSelectLab={setActiveLab}
        showLoop={showLoop}
        onToggleLoop={() => setShowLoop((v) => !v)}
      />

      <main className="main-container">
        {showLoop && <RLLoopBanner onClose={() => setShowLoop(false)} />}

        {activeLab === 'bandit' && <BanditLab />}
        {activeLab === 'gridworld' && <GridWorldLab />}
        {activeLab === 'cartpole' && <CartPoleLab />}
      </main>
    </div>
  );
};

export const App: React.FC = () => (
  <I18nProvider>
    <WatchRLShell />
  </I18nProvider>
);

export default App;
