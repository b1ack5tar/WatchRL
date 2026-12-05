import { describe, expect, it } from 'vitest';
import { BanditSimulation } from '../bandit';
import { CartPoleTrainer } from '../cartpoleAgents';
import { GridAgent, GridWorldEnv, createGridPreset } from '../gridworld';
import { betaPdf } from '../math';

describe('Math & Bandit RL Engine', () => {
  it('computes normalized Beta PDF accurately', () => {
    // Numerical trapezoid integration of Beta(4, 2) over [0, 1] should be ~1.0
    const N = 200;
    let area = 0;
    for (let i = 1; i < N; i++) {
      area += betaPdf(i / N, 4, 2) * (1 / N);
    }
    expect(area).toBeGreaterThan(0.96);
    expect(area).toBeLessThan(1.04);
  });

  it('UCB1 and Thompson Sampling converge to optimal arm with low regret', () => {
    const sim = new BanditSimulation([0.2, 0.45, 0.82, 0.3, 0.55], { epsilon: 0.15, ucbC: 1.4 }, 123);
    for (let i = 0; i < 400; i++) {
      sim.stepAll();
    }
    expect(sim.getOptimalArm()).toBe(2);
    // Thompson Sampling should identify arm 2 heavily (>65% optimal rate over 400 steps)
    const tsRate = sim.agents.thompson.optimalPulls / sim.agents.thompson.stepCount;
    const ucbRate = sim.agents.ucb1.optimalPulls / sim.agents.ucb1.stepCount;
    expect(tsRate).toBeGreaterThan(0.65);
    expect(ucbRate).toBeGreaterThan(0.5);
    // Thompson should have strictly lower regret than random (random regret ~400*(0.82-0.464)=142)
    expect(sim.agents.thompson.cumulativeRegret).toBeLessThan(45);
  });
});

describe('GridWorld Q-Learning vs SARSA', () => {
  it('reproduces Sutton & Barto CliffWalking divergence (Q-Learning hugs cliff, SARSA detours safely)', () => {
    const spec = createGridPreset('cliff');
    const env = new GridWorldEnv(spec);
    const params = { alpha: 0.25, gamma: 0.95, epsilon: 0.15, slipProb: 0 };

    const qAgent = new GridAgent('q-learning', env, 42);
    const sarsaAgent = new GridAgent('sarsa', env, 42);

    qAgent.trainEpisodes(env, params, 800);
    sarsaAgent.trainEpisodes(env, params, 800);

    const qPath = qAgent.getGreedyPath(env);
    const sarsaPath = sarsaAgent.getGreedyPath(env);

    // Both reach the goal
    const qEnd = qPath[qPath.length - 1];
    const sarsaEnd = sarsaPath[sarsaPath.length - 1];
    expect(env.cells[qEnd.r][qEnd.c]).toBe('goal');
    expect(env.cells[sarsaEnd.r][sarsaEnd.c]).toBe('goal');

    // Average row along interior columns (higher row index = closer to bottom cliff row 4)
    const avgRow = (path: { r: number; c: number }[]) => {
      const mid = path.filter((p) => p.c >= 2 && p.c <= 7);
      return mid.reduce((acc, p) => acc + p.r, 0) / Math.max(1, mid.length);
    };

    const qAvgRow = avgRow(qPath);
    const sarsaAvgRow = avgRow(sarsaPath);
    // Q-Learning hugs row 3 (right above cliff row 4); SARSA walks higher up (smaller row index)
    expect(qAvgRow).toBeGreaterThanOrEqual(2.7);
    expect(sarsaAvgRow).toBeLessThan(qAvgRow - 0.5);
  });

  it('demonstrates discount factor gamma on nearby gem vs distant grand treasure', () => {
    const spec = createGridPreset('discount');
    const env = new GridWorldEnv(spec);

    // Myopic agent (low gamma < 0.43) should take the nearby small gem (+12)
    const myopic = new GridAgent('q-learning', env, 99);
    myopic.trainEpisodes(env, { alpha: 0.25, gamma: 0.3, epsilon: 0.2, slipProb: 0 }, 300);
    const myopicPath = myopic.getGreedyPath(env);
    const myopicEnd = myopicPath[myopicPath.length - 1];
    expect(env.cells[myopicEnd.r][myopicEnd.c]).toBe('gem');

    // Far-sighted agent (high gamma > 0.43) should walk past gem to grand treasure (+30)
    const patient = new GridAgent('q-learning', env, 99);
    patient.trainEpisodes(env, { alpha: 0.25, gamma: 0.95, epsilon: 0.22, slipProb: 0 }, 400);
    const patientPath = patient.getGreedyPath(env);
    const patientEnd = patientPath[patientPath.length - 1];
    expect(env.cells[patientEnd.r][patientEnd.c]).toBe('goal');
  });
});

describe('CartPole Deep RL Agents', () => {
  it('Policy Gradient (REINFORCE + Baseline) learns to balance CartPole reliably', () => {
    const trainer = new CartPoleTrainer('policy-gradient', undefined, 7);
    trainer.trainEpisodes(160);
    expect(trainer.bestSteps).toBeGreaterThanOrEqual(200);
    expect(trainer.getAvgLast20()).toBeGreaterThanOrEqual(120);
  });

  it('Double DQN learns to balance CartPole reliably', () => {
    const trainer = new CartPoleTrainer('dqn', undefined, 11);
    trainer.trainEpisodes(160);
    expect(trainer.bestSteps).toBeGreaterThanOrEqual(180);
    expect(trainer.getAvgLast20()).toBeGreaterThanOrEqual(100);
  });
});
