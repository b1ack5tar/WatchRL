import {
  FastForward,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  StepForward,
  Wind,
  Zap,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { LineChart } from '../../components/LineChart';
import { ParamSlider } from '../../components/ParamSlider';
import { useI18n } from '../../i18n';
import {
  CartPoleTrainer,
  type CartPoleAlgo,
  type CartPoleParams,
} from '../../rl/cartpoleAgents';
import { movingAverage } from '../../rl/math';
import { CartPoleCanvas } from './CartPoleCanvas';
import { NeuralBrainView } from './NeuralBrainView';

export const CartPoleLab: React.FC = () => {
  const { t } = useI18n();

  const [trainer] = useState<CartPoleTrainer>(
    () => new CartPoleTrainer('policy-gradient', undefined, 7),
  );
  const [, setTick] = useState(0);

  const [algo, setAlgo] = useState<CartPoleAlgo>('policy-gradient');
  const [params, setParams] = useState<CartPoleParams>(() => ({ ...trainer.params }));
  const [running, setRunning] = useState(false);
  const [trainingMode, setTrainingMode] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [activeExperiment, setActiveExperiment] = useState<string | null>(null);

  const bump = () => setTick((n) => n + 1);

  const updateParams = (patch: Partial<CartPoleParams>) => {
    const next = { ...params, ...patch };
    setParams(next);
    trainer.setParams(next);
    bump();
  };

  const switchAlgo = (nextAlgo: CartPoleAlgo) => {
    setRunning(false);
    trainer.reset(nextAlgo, nextAlgo === 'policy-gradient' ? 7 : 11);
    setAlgo(nextAlgo);
    setParams({ ...trainer.params });
    bump();
  };

  const handleReset = () => {
    setRunning(false);
    trainer.reset(algo, Math.floor(Math.random() * 100000));
    setParams({ ...trainer.params });
    bump();
  };

  const handleTurboEpisodes = (count: number) => {
    trainer.trainEpisodes(count);
    bump();
  };

  const handlePoke = (dir: -1 | 1) => {
    trainer.applyPoke(dir);
    bump();
  };

  useEffect(() => {
    if (!running) return;
    let animId = 0;
    let lastTime = performance.now();
    let acc = 0;
    const stepDurationMs = 20;

    const frame = (now: number) => {
      const dt = Math.min(60, now - lastTime);
      lastTime = now;
      acc += dt * speed;

      let stepsThisFrame = Math.floor(acc / stepDurationMs);
      if (stepsThisFrame > 0) {
        acc -= stepsThisFrame * stepDurationMs;
        stepsThisFrame = Math.min(stepsThisFrame, speed >= 12 ? 18 : 6);
        for (let i = 0; i < stepsThisFrame; i++) {
          trainer.step(trainingMode);
        }
        bump();
      }
      animId = window.requestAnimationFrame(frame);
    };

    animId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(animId);
  }, [running, speed, trainingMode, trainer]);

  const applyExperiment = (expId: 'watchEvolution' | 'instantMastery' | 'compareDQN') => {
    setActiveExperiment(expId);
    if (expId === 'watchEvolution') {
      trainer.reset('policy-gradient', 7);
      setAlgo('policy-gradient');
      setParams({ ...trainer.params });
      setTrainingMode(true);
      setSpeed(4);
      setRunning(true);
      bump();
    } else if (expId === 'instantMastery') {
      trainer.reset('policy-gradient', 7);
      setAlgo('policy-gradient');
      setParams({ ...trainer.params });
      trainer.trainEpisodes(120);
      setTrainingMode(false);
      setSpeed(1);
      setRunning(true);
      bump();
    } else {
      trainer.reset('dqn', 11);
      setAlgo('dqn');
      setParams({ ...trainer.params });
      setTrainingMode(true);
      setSpeed(4);
      setRunning(true);
      bump();
    }
  };

  const telemetry = trainer.lastTelemetry;
  const isMastered = telemetry.avgLast20 >= 180 || telemetry.bestSteps >= 350;

  const history = trainer.episodeHistory;
  const rawSteps = history.map((h) => h.steps);
  const avg20 = movingAverage(rawSteps, 20);

  const chartSeries = [
    {
      id: 'raw',
      label: t.cartpole.chartSurvival,
      color: '#1D4ED8',
      opacity: 0.32,
      strokeWidth: 1.4,
      points: history.map((h) => ({ x: h.episode, y: h.steps })),
    },
    {
      id: 'avg',
      label: t.cartpole.chartAvg20,
      color: '#0F766E',
      strokeWidth: 2.5,
      points: history.map((h, i) => ({ x: h.episode, y: avg20[i] })),
    },
  ];

  return (
    <section aria-label={t.cartpole.title}>
      <div className="lab-header">
        <div className="lab-header-text">
          <div className="lab-eyebrow">{t.cartpole.eyebrow}</div>
          <h1 className="lab-title">{t.cartpole.title}</h1>
          <p className="lab-lead">{t.cartpole.lead}</p>
        </div>

        <div className="segmented">
          <button
            id="cp-algo-pg"
            type="button"
            className={`segmented-btn ${algo === 'policy-gradient' ? 'active' : ''}`}
            onClick={() => switchAlgo('policy-gradient')}
          >
            {t.cartpole.algoPG}
          </button>
          <button
            id="cp-algo-dqn"
            type="button"
            className={`segmented-btn ${algo === 'dqn' ? 'active' : ''}`}
            onClick={() => switchAlgo('dqn')}
          >
            {t.cartpole.algoDQN}
          </button>
        </div>
      </div>

      <div className="workbench">
        {/* LEFT STAGE COLUMN */}
        <div className="stage-column">
          <div className="panel">
            {/* Transport Bar */}
            <div className="control-bar">
              <div className="control-group">
                <button
                  id="cp-btn-play"
                  type="button"
                  className={`btn ${running ? 'btn-amber' : 'btn-primary'}`}
                  onClick={() => setRunning((r) => !r)}
                >
                  {running ? <Pause size={14} /> : <Play size={14} />}
                  {running ? t.controls.pause : t.controls.play}
                </button>
                <button
                  id="cp-btn-step"
                  type="button"
                  className="btn"
                  onClick={() => {
                    trainer.step(trainingMode);
                    bump();
                  }}
                >
                  <StepForward size={14} />
                  {t.controls.step}
                </button>
                <button
                  id="cp-btn-turbo"
                  type="button"
                  className="btn btn-exploit"
                  onClick={() => handleTurboEpisodes(30)}
                >
                  <FastForward size={14} />
                  {t.cartpole.turboBtn}
                </button>
                <button
                  id="cp-btn-reset"
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleReset}
                >
                  <RotateCcw size={14} />
                  {t.controls.reset}
                </button>
              </div>

              <div className="control-group">
                <div className="segmented">
                  {[
                    { val: 1, label: '1×' },
                    { val: 4, label: '4×' },
                    { val: 12, label: '12×' },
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

                <button
                  id="cp-btn-trainmode"
                  type="button"
                  className={`btn btn-sm ${trainingMode ? '' : 'btn-amber'}`}
                  onClick={() => setTrainingMode((m) => !m)}
                >
                  {trainingMode ? <Zap size={13} /> : <Lock size={13} />}
                  {trainingMode ? t.cartpole.trainMode : t.cartpole.evalMode}
                </button>
              </div>
            </div>

            {/* Key Score Strip */}
            <div className="stat-strip" style={{ marginBottom: 12 }}>
              <div className="stat-cell">
                <div className="stat-label">{t.gridworld.statsEpisode}</div>
                <div className="stat-num">{telemetry.episode}</div>
              </div>
              <div className="stat-cell">
                <div className="stat-label">{t.cartpole.currentSteps}</div>
                <div className="stat-num">{telemetry.currentEpSteps}</div>
              </div>
              <div className="stat-cell">
                <div className="stat-label">{t.cartpole.bestSteps}</div>
                <div className="stat-num" style={{ color: 'var(--rl-exploit)' }}>
                  {telemetry.bestSteps}
                </div>
              </div>
              <div className="stat-cell">
                <div className="stat-label">{t.cartpole.avg20Steps}</div>
                <div className="stat-num" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {telemetry.avgLast20.toFixed(0)}
                  {isMastered && <span className="badge badge-exploit">{t.cartpole.masteredBadge}</span>}
                </div>
              </div>
            </div>

            {/* 60fps CartPole Physics Stage */}
            <div className="cartpole-stage-well">
              <CartPoleCanvas telemetry={telemetry} />
            </div>

            {/* Interactive Poke Bar */}
            <div className="poke-bar">
              <div className="control-group">
                <button
                  id="cp-poke-left"
                  type="button"
                  className="btn btn-amber"
                  onClick={() => handlePoke(-1)}
                >
                  <Wind size={14} />
                  {t.cartpole.pokeLeft}
                </button>
                <button
                  id="cp-poke-right"
                  type="button"
                  className="btn btn-amber"
                  onClick={() => handlePoke(1)}
                >
                  <Wind size={14} />
                  {t.cartpole.pokeRight}
                </button>
              </div>
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{t.cartpole.pokeHint}</span>
            </div>
          </div>

          {/* Survival Steps Chart */}
          <div className="panel">
            <LineChart
              title={t.cartpole.chartSurvival}
              series={chartSeries}
              yMin={0}
              referenceLine={{ y: 200, label: '200-step milestone', color: '#0F766E' }}
              formatY={(v) => v.toFixed(0)}
            />
          </div>
        </div>

        {/* RIGHT NEURAL BRAIN & KNOBS COLUMN */}
        <div className="inspector-column">
          <NeuralBrainView telemetry={telemetry} />

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">{t.cartpole.paramsHeading}</h3>
            </div>
            <p className="panel-subtitle" style={{ margin: '0 0 12px', lineHeight: 1.45 }}>
              {algo === 'policy-gradient' ? t.cartpole.algoPGDesc : t.cartpole.algoDQNDesc}
            </p>
            <div className="param-list">
              <ParamSlider
                id="cp-slider-lr"
                label={t.cartpole.lrLabel}
                value={params.learningRate}
                min={0.001}
                max={0.03}
                step={0.001}
                displayValue={params.learningRate.toFixed(3)}
                hint={t.cartpole.lrHint}
                onChange={(v) => updateParams({ learningRate: v })}
              />
              <ParamSlider
                id="cp-slider-gamma"
                label={t.cartpole.gammaLabel}
                value={params.gamma}
                min={0.85}
                max={0.995}
                step={0.005}
                displayValue={params.gamma.toFixed(3)}
                hint={t.cartpole.gammaHint}
                onChange={(v) => updateParams({ gamma: v })}
              />
              {algo === 'policy-gradient' ? (
                <ParamSlider
                  id="cp-slider-ent"
                  label={t.cartpole.explorePGLabel}
                  value={params.exploration}
                  min={0}
                  max={0.08}
                  step={0.005}
                  displayValue={params.exploration.toFixed(3)}
                  hint={t.cartpole.explorePGHint}
                  onChange={(v) => updateParams({ exploration: v })}
                />
              ) : (
                <>
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={params.autoDecayEpsilon}
                      onChange={(e) => updateParams({ autoDecayEpsilon: e.target.checked })}
                    />
                    <span>{t.cartpole.autoDecayLabel}</span>
                  </label>
                  <ParamSlider
                    id="cp-slider-dqn-eps"
                    label={t.cartpole.exploreDQNLabel}
                    value={params.exploration}
                    min={0}
                    max={0.5}
                    step={0.02}
                    disabled={params.autoDecayEpsilon}
                    hint={t.cartpole.exploreDQNHint}
                    onChange={(v) => updateParams({ exploration: v })}
                  />
                </>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">
                <Sparkles size={15} />
                {t.cartpole.experimentsHeading}
              </h3>
            </div>
            <div className="experiment-list">
              {(['watchEvolution', 'instantMastery', 'compareDQN'] as const).map((expKey) => (
                <button
                  key={expKey}
                  type="button"
                  className={`experiment-btn ${activeExperiment === expKey ? 'active' : ''}`}
                  onClick={() => applyExperiment(expKey)}
                >
                  <span>{t.cartpole.experiments[expKey].label}</span>
                  <Play size={13} />
                </button>
              ))}
            </div>
            {activeExperiment && (
              <div className="experiment-insight">
                {
                  t.cartpole.experiments[
                    activeExperiment as 'watchEvolution' | 'instantMastery' | 'compareDQN'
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
