import {
  FastForward,
  Layers,
  Paintbrush,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  StepForward,
  Swords,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { LineChart } from '../../components/LineChart';
import { ParamSlider } from '../../components/ParamSlider';
import { useI18n } from '../../i18n';
import {
  GridAgent,
  GridWorldEnv,
  createGridPreset,
  type CellType,
  type GridAlgo,
  type GridCoord,
  type GridParams,
  type GridPresetId,
} from '../../rl/gridworld';
import { movingAverage } from '../../rl/math';
import { BellmanInspector } from './BellmanInspector';
import { GridCanvas, type GridLayerOptions } from './GridCanvas';

const BRUSH_SPECS: { type: CellType; swatch: string }[] = [
  { type: 'wall', swatch: '#38332E' },
  { type: 'cliff', swatch: '#E11D48' },
  { type: 'mud', swatch: '#D2B48C' },
  { type: 'goal', swatch: '#0F766E' },
  { type: 'gem', swatch: '#F59E0B' },
  { type: 'empty', swatch: '#FAF8F4' },
  { type: 'start', swatch: '#1D4ED8' },
];

interface GridRuntime {
  env: GridWorldEnv;
  qAgent: GridAgent;
  sarsaAgent: GridAgent;
}

function createRuntime(presetId: GridPresetId, seed = 42): GridRuntime {
  const env = new GridWorldEnv(createGridPreset(presetId));
  return {
    env,
    qAgent: new GridAgent('q-learning', env, seed),
    sarsaAgent: new GridAgent('sarsa', env, seed),
  };
}

export const GridWorldLab: React.FC = () => {
  const { t } = useI18n();

  const [runtime, setRuntime] = useState<GridRuntime>(() => createRuntime('cliff', 42));
  const [tick, setTick] = useState(0);
  const [preset, setPreset] = useState<GridPresetId>('cliff');
  const [mode, setMode] = useState<'single' | 'duel'>('duel');
  const [singleAlgo, setSingleAlgo] = useState<GridAlgo>('q-learning');
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<number>(10);
  const [activeBrush, setActiveBrush] = useState<CellType>('wall');
  const [hoveredCell, setHoveredCell] = useState<GridCoord | null>(null);
  const [activeExperiment, setActiveExperiment] = useState<string | null>(null);

  const [params, setParams] = useState<GridParams>({
    alpha: 0.25,
    gamma: 0.95,
    epsilon: 0.12,
    slipProb: 0,
  });

  const [layers, setLayers] = useState<GridLayerOptions>({
    heatmap: true,
    qTriangles: false,
    arrows: true,
    ripples: true,
    greedyPath: true,
  });

  const bump = () => setTick((n) => n + 1);

  const loadPreset = (
    id: GridPresetId,
    customParams?: Partial<GridParams>,
    nextMode?: 'single' | 'duel',
  ) => {
    setRunning(false);
    const spec = createGridPreset(id);
    setRuntime(createRuntime(id, 42));
    setPreset(id);
    if (nextMode) setMode(nextMode);
    setParams({
      alpha: spec.defaultParams.alpha ?? 0.25,
      gamma: spec.defaultParams.gamma ?? 0.95,
      epsilon: spec.defaultParams.epsilon ?? 0.12,
      slipProb: spec.defaultParams.slipProb ?? 0,
      ...customParams,
    });
    bump();
  };

  const resetBrains = () => {
    setRunning(false);
    const seed = Math.floor(Math.random() * 100000);
    runtime.qAgent.reset(runtime.env, seed);
    runtime.sarsaAgent.reset(runtime.env, seed);
    bump();
  };

  const stepSim = (steps = 1) => {
    for (let i = 0; i < steps; i++) {
      if (mode === 'duel') {
        runtime.qAgent.step(runtime.env, params);
        runtime.sarsaAgent.step(runtime.env, params);
      } else if (singleAlgo === 'q-learning') {
        runtime.qAgent.step(runtime.env, params);
      } else {
        runtime.sarsaAgent.step(runtime.env, params);
      }
    }
    bump();
  };

  const fastForwardEpisodes = (count: number) => {
    if (mode === 'duel') {
      runtime.qAgent.trainEpisodes(runtime.env, params, count);
      runtime.sarsaAgent.trainEpisodes(runtime.env, params, count);
    } else if (singleAlgo === 'q-learning') {
      runtime.qAgent.trainEpisodes(runtime.env, params, count);
    } else {
      runtime.sarsaAgent.trainEpisodes(runtime.env, params, count);
    }
    bump();
  };

  useEffect(() => {
    if (!running) return;
    const intervalMs = speed === 1 ? 260 : speed === 5 ? 75 : speed === 10 ? 35 : 18;
    const stepsPerTick = speed === 1 ? 1 : speed === 5 ? 2 : speed === 10 ? 5 : 25;
    const id = window.setInterval(() => {
      if (mode === 'duel') {
        for (let i = 0; i < stepsPerTick; i++) {
          runtime.qAgent.step(runtime.env, params);
          runtime.sarsaAgent.step(runtime.env, params);
        }
      } else {
        const ag = singleAlgo === 'q-learning' ? runtime.qAgent : runtime.sarsaAgent;
        for (let i = 0; i < stepsPerTick; i++) {
          ag.step(runtime.env, params);
        }
      }
      bump();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [running, speed, mode, singleAlgo, params, runtime]);

  const handlePaintCell = (r: number, c: number) => {
    runtime.env.setCell(r, c, activeBrush);
    bump();
  };

  const toggleLayer = (key: keyof GridLayerOptions) => {
    setLayers((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (key === 'qTriangles' && next.qTriangles) next.heatmap = false;
      if (key === 'heatmap' && next.heatmap) next.qTriangles = false;
      return next;
    });
  };

  const applyExperiment = (expId: 'cliffDuel' | 'shortSighted' | 'farSighted' | 'windyBridge') => {
    setActiveExperiment(expId);
    if (expId === 'cliffDuel') {
      const rt = createRuntime('cliff', 42);
      const p: GridParams = { alpha: 0.25, gamma: 0.95, epsilon: 0.14, slipProb: 0 };
      rt.qAgent.trainEpisodes(rt.env, p, 300);
      rt.sarsaAgent.trainEpisodes(rt.env, p, 300);
      setRuntime(rt);
      setPreset('cliff');
      setMode('duel');
      setParams(p);
      setSpeed(5);
      setRunning(true);
      bump();
    } else if (expId === 'shortSighted') {
      const rt = createRuntime('discount', 99);
      const p: GridParams = { alpha: 0.25, gamma: 0.3, epsilon: 0.2, slipProb: 0 };
      rt.qAgent.trainEpisodes(rt.env, p, 220);
      setRuntime(rt);
      setPreset('discount');
      setMode('single');
      setSingleAlgo('q-learning');
      setParams(p);
      setSpeed(1);
      setRunning(true);
      bump();
    } else if (expId === 'farSighted') {
      const rt = createRuntime('discount', 99);
      const p: GridParams = { alpha: 0.25, gamma: 0.95, epsilon: 0.2, slipProb: 0 };
      rt.qAgent.trainEpisodes(rt.env, p, 220);
      setRuntime(rt);
      setPreset('discount');
      setMode('single');
      setSingleAlgo('q-learning');
      setParams(p);
      setSpeed(1);
      setRunning(true);
      bump();
    } else {
      const rt = createRuntime('bridge', 21);
      const p: GridParams = { alpha: 0.22, gamma: 0.95, epsilon: 0.12, slipProb: 0.15 };
      rt.qAgent.trainEpisodes(rt.env, p, 260);
      rt.sarsaAgent.trainEpisodes(rt.env, p, 260);
      setRuntime(rt);
      setPreset('bridge');
      setMode('duel');
      setParams(p);
      setSpeed(5);
      setRunning(true);
      bump();
    }
  };

  const activeAgent = mode === 'single' && singleAlgo === 'sarsa' ? runtime.sarsaAgent : runtime.qAgent;

  const makeSmoothedSeries = (agent: GridAgent, id: string, label: string, color: string) => {
    const returns = agent.episodeHistory.map((e) => e.totalReward);
    const smoothed = movingAverage(returns, 15);
    return {
      id,
      label,
      color,
      points: agent.episodeHistory.map((e, i) => ({ x: e.episode, y: smoothed[i] })),
    };
  };

  const chartSeries =
    mode === 'duel'
      ? [
          makeSmoothedSeries(runtime.qAgent, 'q', 'Q-Learning', '#1D4ED8'),
          makeSmoothedSeries(runtime.sarsaAgent, 'sarsa', 'SARSA', '#0F766E'),
        ]
      : [
          makeSmoothedSeries(
            activeAgent,
            singleAlgo,
            singleAlgo === 'q-learning' ? 'Q-Learning' : 'SARSA',
            singleAlgo === 'q-learning' ? '#1D4ED8' : '#0F766E',
          ),
        ];

  return (
    <section aria-label={t.gridworld.title}>
      <div className="lab-header">
        <div className="lab-header-text">
          <div className="lab-eyebrow">{t.gridworld.eyebrow}</div>
          <h1 className="lab-title">{t.gridworld.title}</h1>
          <p className="lab-lead">{t.gridworld.lead}</p>
        </div>

        <div className="segmented">
          <button
            id="grid-mode-single"
            type="button"
            className={`segmented-btn ${mode === 'single' ? 'active' : ''}`}
            onClick={() => setMode('single')}
          >
            {t.gridworld.modeSingle}
          </button>
          <button
            id="grid-mode-duel"
            type="button"
            className={`segmented-btn ${mode === 'duel' ? 'active' : ''}`}
            onClick={() => setMode('duel')}
          >
            <Swords size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
            {t.gridworld.modeDuel}
          </button>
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
                  id="grid-btn-play"
                  type="button"
                  className={`btn ${running ? 'btn-amber' : 'btn-primary'}`}
                  onClick={() => setRunning((r) => !r)}
                >
                  {running ? <Pause size={14} /> : <Play size={14} />}
                  {running ? t.controls.pause : t.controls.play}
                </button>
                <button id="grid-btn-step" type="button" className="btn" onClick={() => stepSim(1)}>
                  <StepForward size={14} />
                  {t.controls.step}
                </button>
                <button
                  id="grid-btn-ff"
                  type="button"
                  className="btn"
                  onClick={() => fastForwardEpisodes(100)}
                >
                  <FastForward size={14} />
                  +100 {t.controls.episodes}
                </button>
                <button
                  id="grid-btn-reset"
                  type="button"
                  className="btn btn-ghost"
                  onClick={resetBrains}
                >
                  <RotateCcw size={14} />
                  {t.controls.reset}
                </button>
              </div>

              <div className="control-group">
                <div className="segmented">
                  {[
                    { val: 1, label: '1×' },
                    { val: 5, label: '5×' },
                    { val: 10, label: '15×' },
                    { val: 40, label: 'Turbo' },
                  ].map((sp) => (
                    <button
                      key={sp.val}
                      type="button"
                      className={`segmented-btn mono ${speed === sp.val ? 'active' : ''}`}
                      onClick={() => setSpeed(sp.val)}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Map Presets + Single Algo Switch */}
            <div className="bandit-toolbar-row">
              <div className="segmented">
                {(['cliff', 'maze', 'discount', 'bridge'] as GridPresetId[]).map((pid) => (
                  <button
                    key={pid}
                    id={`grid-preset-${pid}`}
                    type="button"
                    className={`segmented-btn ${preset === pid ? 'active' : ''}`}
                    onClick={() => loadPreset(pid)}
                  >
                    {t.gridworld.presets[pid]}
                  </button>
                ))}
              </div>

              {mode === 'single' && (
                <div className="segmented">
                  <button
                    type="button"
                    className={`segmented-btn ${singleAlgo === 'q-learning' ? 'active' : ''}`}
                    onClick={() => setSingleAlgo('q-learning')}
                  >
                    Q-Learning
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${singleAlgo === 'sarsa' ? 'active' : ''}`}
                    onClick={() => setSingleAlgo('sarsa')}
                  >
                    SARSA
                  </button>
                </div>
              )}
            </div>

            {/* Live Map Painter Brush Bar */}
            <div className="grid-paint-bar">
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: 'var(--ink-secondary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  marginRight: 4,
                }}
              >
                <Paintbrush size={13} />
                {t.gridworld.brushesHeading}:
              </span>
              {BRUSH_SPECS.map((b) => (
                <button
                  key={b.type}
                  type="button"
                  className={`brush-btn ${activeBrush === b.type ? 'active' : ''}`}
                  onClick={() => setActiveBrush(b.type)}
                >
                  <span className="brush-swatch" style={{ background: b.swatch }} />
                  {t.gridworld.brushes[b.type]}
                </button>
              ))}
            </div>

            {/* Grid Canvas Stage (Single or Dual Arena Duel) */}
            {mode === 'duel' ? (
              <div className="grid-duel-boards">
                <div className="grid-canvas-wrap">
                  <div className="duel-board-header">
                    <div>
                      <span className="badge badge-agent">Q-Learning</span>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                        {t.gridworld.algoQDesc}
                      </div>
                    </div>
                    <div
                      className="mono"
                      style={{ fontSize: 11.5, textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0 }}
                    >
                      <div>
                        Ep <strong>{runtime.qAgent.episode}</strong>
                      </div>
                      <div style={{ color: 'var(--ink-muted)' }}>
                        R:{' '}
                        {runtime.qAgent.episodeHistory.length > 0
                          ? runtime.qAgent.episodeHistory[
                              runtime.qAgent.episodeHistory.length - 1
                            ].totalReward.toFixed(0)
                          : '—'}
                      </div>
                    </div>
                  </div>
                  <GridCanvas
                    env={runtime.env}
                    agent={runtime.qAgent}
                    renderTick={tick}
                    layers={layers}
                    activeBrush={activeBrush}
                    accentColor="#1D4ED8"
                    hoveredCell={hoveredCell}
                    onHoverCell={setHoveredCell}
                    onPaintCell={handlePaintCell}
                    compact
                  />
                </div>

                <div className="grid-canvas-wrap">
                  <div className="duel-board-header">
                    <div>
                      <span className="badge badge-exploit">SARSA</span>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                        {t.gridworld.algoSarsaDesc}
                      </div>
                    </div>
                    <div
                      className="mono"
                      style={{ fontSize: 11.5, textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0 }}
                    >
                      <div>
                        Ep <strong>{runtime.sarsaAgent.episode}</strong>
                      </div>
                      <div style={{ color: 'var(--ink-muted)' }}>
                        R:{' '}
                        {runtime.sarsaAgent.episodeHistory.length > 0
                          ? runtime.sarsaAgent.episodeHistory[
                              runtime.sarsaAgent.episodeHistory.length - 1
                            ].totalReward.toFixed(0)
                          : '—'}
                      </div>
                    </div>
                  </div>
                  <GridCanvas
                    env={runtime.env}
                    agent={runtime.sarsaAgent}
                    renderTick={tick}
                    layers={layers}
                    activeBrush={activeBrush}
                    accentColor="#0F766E"
                    hoveredCell={hoveredCell}
                    onHoverCell={setHoveredCell}
                    onPaintCell={handlePaintCell}
                    compact
                  />
                </div>
              </div>
            ) : (
              <div className="grid-canvas-wrap">
                <div className="duel-board-header">
                  <span
                    className={`badge ${singleAlgo === 'q-learning' ? 'badge-agent' : 'badge-exploit'}`}
                  >
                    {singleAlgo === 'q-learning' ? t.gridworld.algoQ : t.gridworld.algoSarsa}
                  </span>
                  <div className="control-group mono" style={{ fontSize: 12 }}>
                    <span>
                      {t.gridworld.statsEpisode}: <strong>{activeAgent.episode}</strong>
                    </span>
                    <span>
                      {t.gridworld.statsSteps}: <strong>{activeAgent.totalSteps}</strong>
                    </span>
                  </div>
                </div>
                <GridCanvas
                  env={runtime.env}
                  agent={activeAgent}
                  renderTick={tick}
                  layers={layers}
                  activeBrush={activeBrush}
                  accentColor={singleAlgo === 'q-learning' ? '#1D4ED8' : '#0F766E'}
                  hoveredCell={hoveredCell}
                  onHoverCell={setHoveredCell}
                  onPaintCell={handlePaintCell}
                />
              </div>
            )}

            {/* Visual X-Ray Layer Toggles */}
            <div className="layer-toggles">
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: 'var(--ink-secondary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Layers size={13} />
                {t.gridworld.layersHeading}:
              </span>
              {(
                [
                  ['heatmap', t.gridworld.layerHeatmap],
                  ['qTriangles', t.gridworld.layerQTriangles],
                  ['arrows', t.gridworld.layerArrows],
                  ['ripples', t.gridworld.layerRipples],
                  ['greedyPath', t.gridworld.layerGreedyPath],
                ] as [keyof GridLayerOptions, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`layer-chip ${layers[key] ? 'on' : ''}`}
                  onClick={() => toggleLayer(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={{ marginTop: 8, fontSize: 11.5, color: 'var(--ink-muted)' }}>
              {t.gridworld.paintHint} {mode === 'duel' ? t.gridworld.duelNotice : ''}
            </div>
          </div>

          {/* Learning Curve Chart */}
          <div className="panel">
            <LineChart
              title={`${t.gridworld.chartReturn} (${t.gridworld.chartMovingAvg})`}
              series={chartSeries}
              formatY={(v) => v.toFixed(0)}
            />
          </div>
        </div>

        {/* RIGHT GLASS-BOX INSPECTOR COLUMN */}
        <div className="inspector-column">
          <BellmanInspector agent={activeAgent} hoveredCell={hoveredCell} />

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">{t.gridworld.paramsHeading}</h3>
            </div>
            <div className="param-list">
              <ParamSlider
                id="grid-slider-alpha"
                label={t.gridworld.alphaLabel}
                value={params.alpha}
                min={0.05}
                max={0.8}
                step={0.05}
                hint={t.gridworld.alphaHint}
                onChange={(v) => setParams((p) => ({ ...p, alpha: v }))}
              />
              <ParamSlider
                id="grid-slider-gamma"
                label={t.gridworld.gammaLabel}
                value={params.gamma}
                min={0.2}
                max={0.99}
                step={0.01}
                hint={t.gridworld.gammaHint}
                onChange={(v) => setParams((p) => ({ ...p, gamma: v }))}
              />
              <ParamSlider
                id="grid-slider-eps"
                label={t.gridworld.epsilonLabel}
                value={params.epsilon}
                min={0}
                max={0.5}
                step={0.02}
                hint={t.gridworld.epsilonHint}
                onChange={(v) => setParams((p) => ({ ...p, epsilon: v }))}
              />
              <ParamSlider
                id="grid-slider-slip"
                label={t.gridworld.slipLabel}
                value={params.slipProb}
                min={0}
                max={0.35}
                step={0.05}
                displayValue={`${Math.round(params.slipProb * 100)}%`}
                hint={t.gridworld.slipHint}
                onChange={(v) => setParams((p) => ({ ...p, slipProb: v }))}
              />
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">
                <Sparkles size={15} />
                {t.gridworld.experimentsHeading}
              </h3>
            </div>
            <div className="experiment-list">
              {(['cliffDuel', 'shortSighted', 'farSighted', 'windyBridge'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`experiment-btn ${activeExperiment === key ? 'active' : ''}`}
                  onClick={() => applyExperiment(key)}
                >
                  <span>{t.gridworld.experiments[key].label}</span>
                  <Play size={13} />
                </button>
              ))}
            </div>
            {activeExperiment && (
              <div className="experiment-insight">
                {
                  t.gridworld.experiments[
                    activeExperiment as 'cliffDuel' | 'shortSighted' | 'farSighted' | 'windyBridge'
                  ].insight
                }
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
