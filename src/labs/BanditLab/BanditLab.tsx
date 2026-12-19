import {
  ArrowRight,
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
import React, { useEffect, useId, useMemo, useState } from 'react';
import { LineChart } from '../../components/LineChart';
import { ParamSlider } from '../../components/ParamSlider';
import { useI18n } from '../../i18n';
import { BanditSimulation, type BanditAlgo, type BanditParams } from '../../rl/bandit';
import { betaPdf } from '../../rl/math';
import { BanditBrain } from './BanditBrain';

const ALGO_COLORS: Record<BanditAlgo, string> = {
  'epsilon-greedy': '#FB923C',
  ucb1: '#38BDF8',
  thompson: '#34D399',
};

interface ArmVisualProps {
  armIndex: number;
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
  armIndex,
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
  const uid = useId().replace(/:/g, '');

  const betaPath = useMemo(() => {
    if (algo !== 'thompson') return null;
    const W = 132;
    const H = 114;
    const padX = 8;
    const padBottom = 18;
    const plotW = W - padX * 2;
    const plotH = H - padBottom - 10;
    const samples = 52;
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
    return { W, H, padX, padBottom, plotW, lineD, areaD, sampleX, truthX };
  }, [algo, alpha, beta, lastSample, trueProb]);

  if (algo === 'thompson' && betaPath) {
    const gradId = `beta-grad-${uid}-${armIndex}`;
    return (
      <svg
        viewBox={`0 0 ${betaPath.W} ${betaPath.H}`}
        style={{ width: '100%', height: '100%', display: 'block' }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" stopOpacity={wasSelected ? '0.42' : '0.26'} />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Subtle mid gridline at p=0.5 */}
        <line
          x1={betaPath.padX + betaPath.plotW * 0.5}
          x2={betaPath.padX + betaPath.plotW * 0.5}
          y1={8}
          y2={betaPath.H - betaPath.padBottom}
          stroke="rgba(148, 163, 184, 0.1)"
          strokeWidth="1"
        />

        {/* Baseline */}
        <line
          x1={betaPath.padX}
          x2={betaPath.W - betaPath.padX}
          y1={betaPath.H - betaPath.padBottom}
          y2={betaPath.H - betaPath.padBottom}
          stroke="rgba(148, 163, 184, 0.25)"
          strokeWidth="1"
        />

        {/* Beta density area & luminous stroke */}
        <path d={betaPath.areaD} fill={`url(#${gradId})`} />
        <path
          d={betaPath.lineD}
          fill="none"
          stroke={wasSelected ? '#34D399' : '#10B981'}
          strokeWidth={wasSelected ? '2.2' : '1.7'}
          strokeLinecap="round"
        />

        {/* X-Ray True Probability Reticle */}
        {showTruth && (
          <g>
            <line
              x1={betaPath.truthX}
              x2={betaPath.truthX}
              y1={8}
              y2={betaPath.H - betaPath.padBottom}
              stroke="rgba(248, 250, 252, 0.65)"
              strokeDasharray="3 2.5"
              strokeWidth="1.2"
            />
            <polygon
              points={`${betaPath.truthX},6 ${betaPath.truthX - 3},10 ${betaPath.truthX + 3},10`}
              fill="#F8FAFC"
            />
          </g>
        )}

        {/* Drawn Sample Bead */}
        <line
          x1={betaPath.sampleX}
          x2={betaPath.sampleX}
          y1={14}
          y2={betaPath.H - betaPath.padBottom}
          stroke="#FBBF24"
          strokeWidth={wasSelected ? 1.8 : 1.1}
          opacity={wasSelected ? 0.95 : 0.55}
        />
        {wasSelected && (
          <circle
            cx={betaPath.sampleX}
            cy={betaPath.H - betaPath.padBottom}
            r={8}
            fill="rgba(251, 191, 36, 0.28)"
          />
        )}
        <circle
          cx={betaPath.sampleX}
          cy={betaPath.H - betaPath.padBottom}
          r={wasSelected ? 4.2 : 3}
          fill="#FBBF24"
          stroke="#0E1218"
          strokeWidth="1.3"
        />

        <text
          x={betaPath.padX}
          y={betaPath.H - 4}
          fontSize="8.5"
          fill="#64748B"
          fontFamily="JetBrains Mono, monospace"
        >
          0.0
        </text>
        <text
          x={betaPath.W - betaPath.padX}
          y={betaPath.H - 4}
          textAnchor="end"
          fontSize="8.5"
          fill="#64748B"
          fontFamily="JetBrains Mono, monospace"
        >
          1.0
        </text>
      </svg>
    );
  }

  // Vertical Precision Bar for ε-Greedy & UCB1 on dark scope
  const W = 132;
  const H = 114;
  const maxScale = algo === 'ucb1' ? 1.85 : 1.05;
  const barBottom = H - 18;
  const barTop = 10;
  const barH = barBottom - barTop;

  const estH = Math.min(1, Math.max(0, estimate / maxScale)) * barH;
  const bonusRaw = algo === 'ucb1' ? Math.min(ucbBonus, maxScale - estimate) : 0;
  const bonusH = Math.max(0, (bonusRaw / maxScale) * barH);
  const truthY = barBottom - Math.min(1, trueProb / maxScale) * barH;
  const barGradId = `bar-grad-${uid}-${armIndex}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden="true">
      <defs>
        <linearGradient id={barGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={algo === 'ucb1' ? '#38BDF8' : '#34D399'} stopOpacity="0.95" />
          <stop offset="100%" stopColor={algo === 'ucb1' ? '#0284C7' : '#059669'} stopOpacity="0.55" />
        </linearGradient>
      </defs>

      {/* Ruler ticks */}
      {[0.25, 0.5, 0.75, 1].map((frac) => {
        const y = barBottom - frac * barH;
        return (
          <line
            key={frac}
            x1={22}
            x2={W - 22}
            y1={y}
            y2={y}
            stroke="rgba(148, 163, 184, 0.1)"
            strokeWidth="1"
          />
        );
      })}

      {/* Recessed track */}
      <rect x={44} y={barTop} width={44} height={barH} rx={6} fill="rgba(255, 255, 255, 0.04)" />

      {/* Exploitation Q(a) column */}
      <rect
        x={44}
        y={barBottom - Math.max(2, estH)}
        width={44}
        height={Math.max(2, estH)}
        rx={5}
        fill={`url(#${barGradId})`}
      />

      {/* UCB1 Uncertainty Cap */}
      {algo === 'ucb1' && bonusH > 0.5 && (
        <rect
          x={44}
          y={barBottom - estH - bonusH}
          width={44}
          height={bonusH}
          rx={4}
          fill="#F59E0B"
          opacity={0.78}
        />
      )}

      {/* True probability dashed X-Ray line */}
      {showTruth && (
        <g>
          <line
            x1={26}
            x2={W - 26}
            y1={truthY}
            y2={truthY}
            stroke="#F8FAFC"
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          <circle cx={W - 26} cy={truthY} r={2.6} fill="#F8FAFC" />
        </g>
      )}

      <line x1={22} x2={W - 22} y1={barBottom} y2={barBottom} stroke="rgba(148, 163, 184, 0.25)" strokeWidth="1" />
      <text
        x={W / 2}
        y={H - 4}
        textAnchor="middle"
        fontSize="8.5"
        fill="#64748B"
        fontFamily="JetBrains Mono, monospace"
      >
        {algo === 'ucb1' ? 'Q + BONUS' : 'EST. Q(a)'}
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
    opacity: algo === focusAlgo ? 1 : 0.68,
    areaFill: algo === focusAlgo,
    points: sim.agents[algo].history.map((pt) => ({
      x: pt.step,
      y: chartMetric === 'regret' ? pt.regret : pt.optimalRate,
    })),
  }));

  const expList: ('greedyTrap' | 'thompsonMagic' | 'driftChaos')[] = [
    'greedyTrap',
    'thompsonMagic',
    'driftChaos',
  ];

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
            {/* Transport Control Bar */}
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
                  className="btn btn-exploit"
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
              </div>
            </div>

            {/* Clean World Toggles Row */}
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

            {/* Unified Deep Optical Probability Rack */}
            <div className="optical-viewport">
              <div className="optical-viewport-bar">
                <span className="optical-label">
                  <span className={`live-dot ${running ? '' : 'paused'}`} />
                  {t.bandit.algoLabels[focusAlgo]}
                </span>
                <span className="mono" style={{ fontSize: 11, color: '#94a3b8' }}>
                  t = {focusedAgent.stepCount} {t.controls.steps}
                </span>
              </div>

              <div className="bandit-rack">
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
                      className={`bandit-channel ${selectedClass}`}
                      onClick={() => handleManualPull(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleManualPull(idx);
                        }
                      }}
                    >
                      <div className="bandit-arm-header">
                        <span className="bandit-arm-id">CH 0{idx + 1}</span>
                        {showTruth && isBest ? (
                          <span className="badge badge-dark-exploit">{t.bandit.optimalBadge}</span>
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
                          armIndex={idx}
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
                            <strong style={{ color: '#FBBF24' }}>
                              +{Math.min(arm.ucbBonus, 9.99).toFixed(2)}
                            </strong>
                          </div>
                        )}
                        {focusAlgo === 'thompson' && (
                          <div className="bandit-metric-row">
                            <span>{t.bandit.sampledTheta}</span>
                            <strong style={{ color: '#FBBF24' }}>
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
                              borderTop: '1px dashed rgba(255,255,255,0.1)',
                              paddingTop: 4,
                              marginTop: 2,
                            }}
                          >
                            <span>{t.bandit.trueProb}</span>
                            <strong style={{ color: isBest ? '#34D399' : '#E2E8F0' }}>
                              {(trueP * 100).toFixed(0)}%
                            </strong>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Integrated 3-Way Synchronized Race Dock */}
              <div className="bandit-race-dock">
                {(['epsilon-greedy', 'ucb1', 'thompson'] as BanditAlgo[]).map((algo) => {
                  const ag = sim.agents[algo];
                  const optPct = ag.stepCount > 0 ? (ag.optimalPulls / ag.stepCount) * 100 : 0;
                  return (
                    <div
                      key={algo}
                      className={`race-row ${algo === focusAlgo ? 'active' : ''}`}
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
                        <span className="mono" style={{ fontSize: 11, color: ALGO_COLORS[algo], fontWeight: 600 }}>
                          {optPct.toFixed(0)}% opt
                        </span>
                      </div>
                      <div className="race-bar-track">
                        <div
                          className="race-bar-fill"
                          style={{ width: `${optPct.toFixed(1)}%`, background: ALGO_COLORS[algo] }}
                        />
                      </div>
                      <div className="race-metrics-row">
                        <span>
                          Regret <strong>{ag.cumulativeRegret.toFixed(2)}</strong>
                        </span>
                        <span>
                          Reward <strong>{ag.totalReward}/{ag.stepCount}</strong>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Human Manual Play Bar */}
              {sim.humanPulls > 0 && (
                <div className="human-strip">
                  <div>
                    <strong>{t.bandit.humanTitle}</strong>
                    <span style={{ opacity: 0.78, marginLeft: 8 }}>{t.bandit.humanSubtitle}</span>
                  </div>
                  <div className="control-group mono">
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
          </div>

          {/* Oscilloscope Multi-Algorithm Telemetry Chart */}
          <div className="panel panel-tight">
            <div className="panel-header" style={{ marginBottom: 10 }}>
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
              {expList.map((expKey, i) => (
                <button
                  key={expKey}
                  type="button"
                  className={`experiment-btn ${activeExperiment === expKey ? 'active' : ''}`}
                  onClick={() => applyExperiment(expKey)}
                >
                  <span className="experiment-btn-left">
                    <span className="experiment-idx">0{i + 1}</span>
                    <span>{t.bandit.experiments[expKey].label}</span>
                  </span>
                  <ArrowRight size={13} />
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
