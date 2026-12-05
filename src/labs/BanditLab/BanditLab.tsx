import {
  Eye,
  EyeOff,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  StepForward,
  Waves,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { LineChart } from '../../components/LineChart';
import { ParamSlider } from '../../components/ParamSlider';
import { useI18n } from '../../i18n';
import { BanditSimulation, type BanditAlgo, type BanditParams } from '../../rl/bandit';
import { betaPdf } from '../../rl/math';
import { BanditBrain } from './BanditBrain';

const ALGO_COLORS: Record<BanditAlgo, string> = {
  'epsilon-greedy': '#C2410C',
  ucb1: '#1D4ED8',
  thompson: '#0F766E',
};

interface ArmVisualProps {
  algo: BanditAlgo;
  estimate: number;
  ucbBonus: number;
  alpha: number;
  beta: number;
  lastSample: number;
  trueProb: number;
  showTruth: boolean;
  wasSelected: boolean;
}

const ArmVisual: React.FC<ArmVisualProps> = ({
  algo,
  estimate,
  ucbBonus,
  alpha,
  beta,
  lastSample,
  trueProb,
  showTruth,
  wasSelected,
}) => {
  // Thompson Sampling: render exact Beta(alpha, beta) posterior density curve + sampled dot
  const betaPath = useMemo(() => {
    if (algo !== 'thompson') return null;
    const W = 120;
    const H = 104;
    const padX = 6;
    const padBottom = 14;
    const plotW = W - padX * 2;
    const plotH = H - padBottom - 8;
    const samples = 48;
    const ys: number[] = [];
    let maxY = 1.2;
    for (let i = 0; i <= samples; i++) {
      const x = 0.01 + (i / samples) * 0.98;
      const y = betaPdf(x, alpha, beta);
      ys.push(y);
      if (y > maxY) maxY = y;
    }
    const pts = ys.map((y, i) => {
      const px = padX + (i / samples) * plotW;
      const py = H - padBottom - (y / maxY) * plotH;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    });
    const lineD = `M${pts.join(' L')}`;
    const areaD = `M${padX},${H - padBottom} L${pts.join(' L')} L${W - padX},${H - padBottom} Z`;
    const sampleX = padX + lastSample * plotW;
    const truthX = padX + trueProb * plotW;
    return { W, H, padX, padBottom, lineD, areaD, sampleX, truthX };
  }, [algo, alpha, beta, lastSample, trueProb]);

  if (algo === 'thompson' && betaPath) {
    return (
      <svg
        viewBox={`0 0 ${betaPath.W} ${betaPath.H}`}
        style={{ width: '100%', height: '100%', display: 'block' }}
        aria-hidden="true"
      >
        {/* Axis */}
        <line
          x1={betaPath.padX}
          x2={betaPath.W - betaPath.padX}
          y1={betaPath.H - betaPath.padBottom}
          y2={betaPath.H - betaPath.padBottom}
          stroke="#D6D0C4"
          strokeWidth="1"
        />
        {/* Beta density area & stroke */}
        <path d={betaPath.areaD} fill="rgba(15, 118, 110, 0.16)" />
        <path d={betaPath.lineD} fill="none" stroke="#0F766E" strokeWidth="2" />

        {/* True probability X-Ray line */}
        {showTruth && (
          <line
            x1={betaPath.truthX}
            x2={betaPath.truthX}
            y1={6}
            y2={betaPath.H - betaPath.padBottom}
            stroke="#1C1917"
            strokeDasharray="3 2"
            strokeWidth="1.2"
          />
        )}

        {/* Drawn sample bead */}
        <line
          x1={betaPath.sampleX}
          x2={betaPath.sampleX}
          y1={12}
          y2={betaPath.H - betaPath.padBottom}
          stroke="#D97706"
          strokeWidth={wasSelected ? 2 : 1.2}
          opacity={wasSelected ? 1 : 0.6}
        />
        <circle
          cx={betaPath.sampleX}
          cy={betaPath.H - betaPath.padBottom}
          r={wasSelected ? 4.4 : 3.1}
          fill={wasSelected ? '#F59E0B' : '#B45309'}
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />

        <text x={betaPath.padX} y={betaPath.H - 2} fontSize="8.5" fill="#8A8277" fontFamily="JetBrains Mono">
          0
        </text>
        <text
          x={betaPath.W - betaPath.padX}
          y={betaPath.H - 2}
          textAnchor="end"
          fontSize="8.5"
          fill="#8A8277"
          fontFamily="JetBrains Mono"
        >
          1.0
        </text>
      </svg>
    );
  }

  // Vertical gauge for ε-Greedy and UCB1 (UCB1 stacks Amber exploration bonus on top of Teal Q-estimate)
  const W = 120;
  const H = 104;
  const maxScale = algo === 'ucb1' ? 1.8 : 1.05;
  const barBottom = H - 14;
  const barTop = 10;
  const barH = barBottom - barTop;

  const estH = Math.min(1, Math.max(0, estimate / maxScale)) * barH;
  const bonusRaw = algo === 'ucb1' ? Math.min(ucbBonus, maxScale - estimate) : 0;
  const bonusH = Math.max(0, (bonusRaw / maxScale) * barH);
  const truthY = barBottom - Math.min(1, trueProb / maxScale) * barH;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden="true">
      {/* Background track */}
      <rect x={38} y={barTop} width={44} height={barH} rx={5} fill="#F2EFE8" />
      {/* Exploitation estimate bar */}
      <rect
        x={38}
        y={barBottom - estH}
        width={44}
        height={Math.max(2, estH)}
        rx={4}
        fill={algo === 'ucb1' ? '#1D4ED8' : '#0F766E'}
        opacity={0.88}
      />
      {/* UCB1 Uncertainty bonus stacked on top */}
      {algo === 'ucb1' && bonusH > 0.5 && (
        <rect
          x={38}
          y={barBottom - estH - bonusH}
          width={44}
          height={bonusH}
          rx={3}
          fill="#F59E0B"
          opacity={0.82}
        />
      )}

      {/* True probability dashed X-Ray indicator */}
      {showTruth && (
        <g>
          <line
            x1={26}
            x2={94}
            y1={truthY}
            y2={truthY}
            stroke="#1C1917"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <circle cx={94} cy={truthY} r={2.8} fill="#1C1917" />
        </g>
      )}

      {/* Baseline */}
      <line x1={22} x2={98} y1={barBottom} y2={barBottom} stroke="#D6D0C4" strokeWidth="1" />
      <text
        x={W / 2}
        y={H - 2}
        textAnchor="middle"
        fontSize="8.5"
        fill="#8A8277"
        fontFamily="JetBrains Mono"
      >
        {algo === 'ucb1' ? 'Q + bonus' : 'Est. Q(a)'}
      </text>
    </svg>
  );
};

export const BanditLab: React.FC = () => {
  const { t } = useI18n();
  const [sim] = useState<BanditSimulation>(() => new BanditSimulation());
  const [, setTick] = useState(0);

  const [focusAlgo, setFocusAlgo] = useState<BanditAlgo>('thompson');
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<number>(3);
  const [showTruth, setShowTruth] = useState(false);
  const [chartMetric, setChartMetric] = useState<'regret' | 'optimal'>('regret');
  const [params, setParams] = useState<BanditParams>(() => ({ ...sim.params }));
  const [activeExperiment, setActiveExperiment] = useState<string | null>(null);

  const bump = () => setTick((n) => n + 1);

  const updateParams = (patch: Partial<BanditParams>) => {
    const next = { ...params, ...patch };
    setParams(next);
    sim.setParams(next);
    bump();
  };

  useEffect(() => {
    if (!running) return;
    const intervalMs = speed === 1 ? 420 : speed === 3 ? 130 : speed === 10 ? 45 : 22;
    const stepsPerTick = speed >= 20 ? 4 : 1;
    const id = window.setInterval(() => {
      for (let i = 0; i < stepsPerTick; i++) {
        sim.stepAll();
      }
      bump();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [running, speed, sim]);

  const handleStep = () => {
    sim.stepAll();
    bump();
  };

  const handleFastForward = () => {
    for (let i = 0; i < 100; i++) {
      sim.stepAll();
    }
    bump();
  };

  const handleReset = (shuffle = false) => {
    setRunning(false);
    sim.reset(!shuffle, Math.floor(Math.random() * 100000));
    bump();
  };

  const handleManualPull = (armIndex: number) => {
    sim.manualPull(armIndex);
    bump();
  };

  const applyExperiment = (expId: 'greedyTrap' | 'thompsonMagic' | 'driftChaos') => {
    setActiveExperiment(expId);
    setRunning(false);
    if (expId === 'greedyTrap') {
      sim.reset(true, 17);
      updateParams({ epsilon: 0, ucbC: 1.4, drifting: false, stepSize: 0 });
      setFocusAlgo('epsilon-greedy');
      setShowTruth(true);
      setChartMetric('regret');
      setSpeed(10);
      setRunning(true);
    } else if (expId === 'thompsonMagic') {
      sim.reset(true, 42);
      updateParams({ epsilon: 0.15, ucbC: 1.4, drifting: false, stepSize: 0 });
      setFocusAlgo('thompson');
      setShowTruth(true);
      setChartMetric('optimal');
      setSpeed(3);
      setRunning(true);
    } else {
      sim.reset(true, 73);
      updateParams({ epsilon: 0.15, ucbC: 1.2, drifting: true, stepSize: 0.25 });
      setFocusAlgo('epsilon-greedy');
      setShowTruth(true);
      setChartMetric('regret');
      setSpeed(10);
      setRunning(true);
    }
  };

  const focusedAgent = sim.agents[focusAlgo];
  const optimalArm = sim.getOptimalArm();

  const chartSeries = (['epsilon-greedy', 'ucb1', 'thompson'] as BanditAlgo[]).map((algo) => ({
    id: algo,
    label: t.bandit.algoLabels[algo],
    color: ALGO_COLORS[algo],
    strokeWidth: algo === focusAlgo ? 2.6 : 1.7,
    opacity: algo === focusAlgo ? 1 : 0.72,
    points: sim.agents[algo].history.map((pt) => ({
      x: pt.step,
      y: chartMetric === 'regret' ? pt.regret : pt.optimalRate,
    })),
  }));

  return (
    <section aria-label={t.bandit.title}>
      <div className="lab-header">
        <div className="lab-header-text">
          <div className="lab-eyebrow">{t.bandit.eyebrow}</div>
          <h1 className="lab-title">{t.bandit.title}</h1>
          <p className="lab-lead">{t.bandit.lead}</p>
        </div>

        <div className="segmented" role="tablist" aria-label="Focus algorithm">
          {(['epsilon-greedy', 'ucb1', 'thompson'] as BanditAlgo[]).map((algo) => (
            <button
              key={algo}
              id={`bandit-algo-${algo}`}
              type="button"
              className={`segmented-btn ${focusAlgo === algo ? 'active' : ''}`}
              onClick={() => setFocusAlgo(algo)}
            >
              <span
                className="legend-dot"
                style={{ background: ALGO_COLORS[algo], width: 7, height: 7, marginRight: 5 }}
              />
              {t.bandit.algoLabels[algo]}
            </button>
          ))}
        </div>
      </div>

      <div className="workbench">
        {/* LEFT STAGE COLUMN */}
        <div className="stage-column">
          <div className="panel">
            {/* Shared Control Bar */}
            <div className="control-bar">
              <div className="control-group">
                <button
                  id="bandit-btn-play"
                  type="button"
                  className={`btn ${running ? 'btn-amber' : 'btn-primary'}`}
                  onClick={() => setRunning((r) => !r)}
                >
                  {running ? <Pause size={14} /> : <Play size={14} />}
                  {running ? t.controls.pause : t.controls.play}
                </button>
                <button id="bandit-btn-step" type="button" className="btn" onClick={handleStep}>
                  <StepForward size={14} />
                  {t.controls.step}
                </button>
                <button
                  id="bandit-btn-ff"
                  type="button"
                  className="btn"
                  onClick={handleFastForward}
                >
                  <FastForward size={14} />
                  +100
                </button>
                <button
                  id="bandit-btn-reset"
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => handleReset(false)}
                >
                  <RotateCcw size={14} />
                  {t.controls.reset}
                </button>
              </div>

              <div className="control-group">
                <div className="segmented">
                  {[1, 3, 10, 20].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      className={`segmented-btn mono ${speed === sp ? 'active' : ''}`}
                      onClick={() => setSpeed(sp)}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
                <span className="badge badge-agent">
                  t = {focusedAgent.stepCount} {t.controls.steps}
                </span>
              </div>
            </div>

            {/* World Toggles Row */}
            <div className="bandit-toolbar-row">
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {t.bandit.clickToPullHint}
              </span>
              <div className="control-group">
                <button
                  id="bandit-btn-truth"
                  type="button"
                  className={`btn btn-sm ${showTruth ? 'btn-exploit' : ''}`}
                  onClick={() => setShowTruth((s) => !s)}
                >
                  {showTruth ? <EyeOff size={13} /> : <Eye size={13} />}
                  {showTruth ? t.bandit.hideTruth : t.bandit.peekTruth}
                </button>
                <button
                  id="bandit-btn-drift"
                  type="button"
                  className={`btn btn-sm ${params.drifting ? 'btn-amber' : ''}`}
                  onClick={() => updateParams({ drifting: !params.drifting })}
                >
                  <Waves size={13} />
                  {t.bandit.driftToggle}
                </button>
                <button
                  id="bandit-btn-shuffle"
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handleReset(true)}
                >
                  <Shuffle size={13} />
                  {t.bandit.shuffleArms}
                </button>
              </div>
            </div>

            {/* 5 Interactive Bandit Machines */}
            <div className="bandit-stage-grid">
              {focusedAgent.arms.map((arm, idx) => {
                const isLastSelected = focusedAgent.lastTrace?.selectedArm === idx;
                const selectedClass = isLastSelected
                  ? focusedAgent.lastTrace?.wasExploration
                    ? 'selected-explore'
                    : 'selected-exploit'
                  : '';
                const trueP = sim.trueProbs[idx];
                const isBest = idx === optimalArm;
                const isHumanLast = sim.humanLastArm === idx;

                return (
                  <div
                    key={idx}
                    id={`bandit-arm-${idx}`}
                    role="button"
                    tabIndex={0}
                    className={`bandit-arm-card ${selectedClass}`}
                    onClick={() => handleManualPull(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleManualPull(idx);
                      }
                    }}
                  >
                    <div className="bandit-arm-header">
                      <span className="bandit-arm-id">ARM #{idx + 1}</span>
                      {showTruth && isBest ? (
                        <span className="badge badge-exploit">{t.bandit.optimalBadge}</span>
                      ) : isLastSelected ? (
                        <span
                          className={`bandit-reward-pop ${
                            focusedAgent.lastTrace?.reward ? 'win' : 'loss'
                          }`}
                        >
                          +{focusedAgent.lastTrace?.reward ?? 0}
                        </span>
                      ) : isHumanLast ? (
                        <span
                          className={`bandit-reward-pop ${sim.humanLastReward ? 'win' : 'loss'}`}
                        >
                          YOU +{sim.humanLastReward}
                        </span>
                      ) : null}
                    </div>

                    <div className="bandit-visual-well">
                      <ArmVisual
                        algo={focusAlgo}
                        estimate={arm.estimate}
                        ucbBonus={arm.ucbBonus}
                        alpha={arm.alpha}
                        beta={arm.beta}
                        lastSample={arm.lastSample}
                        trueProb={trueP}
                        showTruth={showTruth}
                        wasSelected={isLastSelected}
                      />
                    </div>

                    <div className="bandit-arm-metrics">
                      <div className="bandit-metric-row">
                        <span>{t.bandit.estMean}</span>
                        <strong>{arm.pulls > 0 ? arm.estimate.toFixed(2) : '—'}</strong>
                      </div>
                      {focusAlgo === 'ucb1' && (
                        <div className="bandit-metric-row">
                          <span>{t.bandit.ucbBonus}</span>
                          <strong style={{ color: 'var(--rl-explore)' }}>
                            +{Math.min(arm.ucbBonus, 9.99).toFixed(2)}
                          </strong>
                        </div>
                      )}
                      {focusAlgo === 'thompson' && (
                        <div className="bandit-metric-row">
                          <span>{t.bandit.sampledTheta}</span>
                          <strong style={{ color: 'var(--rl-explore)' }}>
                            {arm.lastSample.toFixed(2)}
                          </strong>
                        </div>
                      )}
                      <div className="bandit-metric-row">
                        <span>{t.bandit.pulls}</span>
                        <strong>{arm.pulls}</strong>
                      </div>
                      {showTruth && (
                        <div
                          className="bandit-metric-row"
                          style={{
                            borderTop: '1px dashed var(--border-subtle)',
                            paddingTop: 3,
                            marginTop: 2,
                          }}
                        >
                          <span>{t.bandit.trueProb}</span>
                          <strong style={{ color: isBest ? 'var(--rl-exploit)' : 'var(--ink-primary)' }}>
                            {(trueP * 100).toFixed(0)}%
                          </strong>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3-Way Synchronized Race Scoreboard */}
            <div className="bandit-race-summary">
              {(['epsilon-greedy', 'ucb1', 'thompson'] as BanditAlgo[]).map((algo) => {
                const ag = sim.agents[algo];
                const optPct = ag.stepCount > 0 ? (ag.optimalPulls / ag.stepCount) * 100 : 0;
                return (
                  <div
                    key={algo}
                    className="race-card"
                    style={{
                      borderColor: algo === focusAlgo ? ALGO_COLORS[algo] : undefined,
                      cursor: 'pointer',
                    }}
                    onClick={() => setFocusAlgo(algo)}
                  >
                    <div className="race-card-top">
                      <span className="race-card-name">
                        <span
                          className="legend-dot"
                          style={{ background: ALGO_COLORS[algo], marginRight: 0 }}
                        />
                        {t.bandit.algoLabels[algo]}
                      </span>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                        {optPct.toFixed(0)}% opt
                      </span>
                    </div>
                    <div className="race-metrics-row">
                      <span>Regret</span>
                      <strong style={{ color: 'var(--ink-primary)' }}>
                        {ag.cumulativeRegret.toFixed(2)}
                      </strong>
                    </div>
                    <div className="race-metrics-row">
                      <span>Reward</span>
                      <strong>
                        {ag.totalReward} / {ag.stepCount}
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Human Manual Play Strip */}
            {sim.humanPulls > 0 && (
              <div className="human-strip">
                <div>
                  <strong style={{ fontSize: 12.5 }}>{t.bandit.humanTitle}</strong>
                  <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginLeft: 8 }}>
                    {t.bandit.humanSubtitle}
                  </span>
                </div>
                <div className="control-group mono" style={{ fontSize: 12 }}>
                  <span>
                    {t.bandit.humanHits}: <strong>{sim.humanReward}/{sim.humanPulls}</strong>
                  </span>
                  <span>
                    {t.bandit.humanRegret}: <strong>{sim.humanRegret.toFixed(2)}</strong>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Live Multi-Algorithm Telemetry Chart */}
          <div className="panel">
            <div className="panel-header">
              <div className="segmented">
                <button
                  type="button"
                  className={`segmented-btn ${chartMetric === 'regret' ? 'active' : ''}`}
                  onClick={() => setChartMetric('regret')}
                >
                  {t.bandit.chartRegret}
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${chartMetric === 'optimal' ? 'active' : ''}`}
                  onClick={() => setChartMetric('optimal')}
                >
                  {t.bandit.chartOptimal}
                </button>
              </div>
            </div>

            <LineChart
              title={chartMetric === 'regret' ? t.bandit.chartRegret : t.bandit.chartOptimal}
              series={chartSeries}
              yMin={0}
              yMax={chartMetric === 'optimal' ? 100 : undefined}
              formatY={(v) => (chartMetric === 'optimal' ? `${v.toFixed(0)}%` : v.toFixed(1))}
            />
          </div>
        </div>

        {/* RIGHT GLASS-BOX INSPECTOR COLUMN */}
        <div className="inspector-column">
          <BanditBrain algo={focusAlgo} agent={focusedAgent} params={params} />

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">{t.bandit.paramsHeading}</h3>
            </div>
            <div className="param-list">
              <ParamSlider
                id="bandit-slider-eps"
                label={t.bandit.epsilonLabel}
                value={params.epsilon}
                min={0}
                max={0.5}
                step={0.01}
                displayValue={params.epsilon.toFixed(2)}
                hint={t.bandit.epsilonHint}
                onChange={(v) => updateParams({ epsilon: v })}
              />
              <ParamSlider
                id="bandit-slider-ucb"
                label={t.bandit.ucbCLabel}
                value={params.ucbC}
                min={0.1}
                max={3.0}
                step={0.1}
                displayValue={params.ucbC.toFixed(1)}
                hint={t.bandit.ucbCHint}
                onChange={(v) => updateParams({ ucbC: v })}
              />
              <ParamSlider
                id="bandit-slider-alpha"
                label={t.bandit.stepSizeLabel}
                value={params.stepSize}
                min={0}
                max={0.5}
                step={0.05}
                displayValue={params.stepSize === 0 ? t.bandit.stepSizeAvg : params.stepSize.toFixed(2)}
                hint={t.bandit.stepSizeHint}
                onChange={(v) => updateParams({ stepSize: v })}
              />
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">
                <Sparkles size={15} />
                {t.bandit.experimentsHeading}
              </h3>
            </div>
            <div className="experiment-list">
              {(['greedyTrap', 'thompsonMagic', 'driftChaos'] as const).map((expKey) => (
                <button
                  key={expKey}
                  type="button"
                  className={`experiment-btn ${activeExperiment === expKey ? 'active' : ''}`}
                  onClick={() => applyExperiment(expKey)}
                >
                  <span>{t.bandit.experiments[expKey].label}</span>
                  <Play size={13} />
                </button>
              ))}
            </div>
            {activeExperiment && (
              <div className="experiment-insight">
                {t.bandit.experiments[activeExperiment as 'greedyTrap' | 'thompsonMagic' | 'driftChaos'].insight}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
