import { SeededRNG, argmaxRandomTie, clamp } from './math';

export type BanditAlgo = 'epsilon-greedy' | 'ucb1' | 'thompson';

export interface BanditParams {
  epsilon: number;
  ucbC: number;
  drifting: boolean;
  /** Optional constant step size (0 = exact sample average) */
  stepSize: number;
}

export interface ArmStats {
  pulls: number;
  wins: number;
  losses: number;
  estimate: number;
  /** Beta(alpha, beta) posterior parameters */
  alpha: number;
  beta: number;
  /** Latest UCB1 exploration bonus */
  ucbBonus: number;
  /** Latest Thompson sampled theta */
  lastSample: number;
}

export interface BanditStepTrace {
  step: number;
  algo: BanditAlgo;
  selectedArm: number;
  reward: number;
  optimalArm: number;
  wasOptimal: boolean;
  wasExploration: boolean;
  regretDelta: number;
  cumulativeRegret: number;
  /** Decision breakdown for Glass-Box Inspector */
  randDraw?: number;
  ucbScores?: number[];
  thompsonSamples?: number[];
  estimatesSnapshot: number[];
}

export interface BanditTelemetryPoint {
  step: number;
  regret: number;
  optimalRate: number;
  avgReward: number;
}

export const DEFAULT_ARM_PROBS = [0.22, 0.48, 0.76, 0.35, 0.62];

export class BanditAgent {
  readonly algo: BanditAlgo;
  readonly k: number;
  arms: ArmStats[];
  stepCount = 0;
  totalReward = 0;
  optimalPulls = 0;
  cumulativeRegret = 0;
  lastTrace: BanditStepTrace | null = null;
  history: BanditTelemetryPoint[] = [];

  constructor(algo: BanditAlgo, k: number) {
    this.algo = algo;
    this.k = k;
    this.arms = Array.from({ length: k }, () => ({
      pulls: 0,
      wins: 0,
      losses: 0,
      estimate: 0,
      alpha: 1,
      beta: 1,
      ucbBonus: 0,
      lastSample: 0.5,
    }));
  }

  selectAction(params: BanditParams, rng: SeededRNG): {
    arm: number;
    wasExploration: boolean;
    randDraw?: number;
    ucbScores?: number[];
    thompsonSamples?: number[];
  } {
    const t = this.stepCount + 1;

    if (this.algo === 'epsilon-greedy') {
      const randDraw = rng.next();
      if (randDraw < params.epsilon) {
        const arm = rng.nextInt(this.k);
        return { arm, wasExploration: true, randDraw };
      }
      const estimates = this.arms.map((a) => a.estimate);
      const arm = argmaxRandomTie(estimates, rng);
      return { arm, wasExploration: false, randDraw };
    }

    if (this.algo === 'ucb1') {
      const ucbScores = new Array<number>(this.k);
      for (let i = 0; i < this.k; i++) {
        const arm = this.arms[i];
        if (arm.pulls === 0) {
          arm.ucbBonus = 2.0;
          ucbScores[i] = Number.POSITIVE_INFINITY;
        } else {
          const bonus = params.ucbC * Math.sqrt(Math.log(Math.max(1, t)) / arm.pulls);
          arm.ucbBonus = bonus;
          ucbScores[i] = arm.estimate + bonus;
        }
      }
      const bestPure = argmaxRandomTie(
        this.arms.map((a) => a.estimate),
        rng,
      );
      const arm = argmaxRandomTie(ucbScores, rng);
      const wasExploration = arm !== bestPure || this.arms[arm].pulls === 0;
      return { arm, wasExploration, ucbScores };
    }

    // Thompson Sampling (exact Beta-Bernoulli posterior)
    const samples = new Array<number>(this.k);
    for (let i = 0; i < this.k; i++) {
      const s = rng.sampleBeta(this.arms[i].alpha, this.arms[i].beta);
      this.arms[i].lastSample = s;
      samples[i] = s;
    }
    const bestMean = argmaxRandomTie(
      this.arms.map((a) => a.alpha / (a.alpha + a.beta)),
      rng,
    );
    const arm = argmaxRandomTie(samples, rng);
    return {
      arm,
      wasExploration: arm !== bestMean,
      thompsonSamples: samples,
    };
  }

  update(
    armIndex: number,
    reward: number,
    trueProbs: number[],
    params: BanditParams,
    meta: {
      wasExploration: boolean;
      randDraw?: number;
      ucbScores?: number[];
      thompsonSamples?: number[];
    },
  ): BanditStepTrace {
    this.stepCount += 1;
    const arm = this.arms[armIndex];
    arm.pulls += 1;
    if (reward > 0) {
      arm.wins += 1;
      arm.alpha += 1;
    } else {
      arm.losses += 1;
      arm.beta += 1;
    }

    // In drifting environments, decay Beta evidence gently so Thompson can adapt too
    if (params.drifting && arm.alpha + arm.beta > 40) {
      arm.alpha = 1 + (arm.alpha - 1) * 0.96;
      arm.beta = 1 + (arm.beta - 1) * 0.96;
    }

    if (params.stepSize > 0) {
      arm.estimate += params.stepSize * (reward - arm.estimate);
    } else {
      arm.estimate += (reward - arm.estimate) / arm.pulls;
    }

    // Recompute UCB bonus display so bars are always fresh
    for (let i = 0; i < this.k; i++) {
      const a = this.arms[i];
      a.ucbBonus =
        a.pulls === 0
          ? 2.0
          : params.ucbC * Math.sqrt(Math.log(Math.max(1, this.stepCount)) / a.pulls);
    }

    let optimalProb = -1;
    let optimalArm = 0;
    for (let i = 0; i < trueProbs.length; i++) {
      if (trueProbs[i] > optimalProb) {
        optimalProb = trueProbs[i];
        optimalArm = i;
      }
    }

    const regretDelta = Math.max(0, optimalProb - trueProbs[armIndex]);
    this.cumulativeRegret += regretDelta;
    this.totalReward += reward;
    const wasOptimal = trueProbs[armIndex] >= optimalProb - 1e-9;
    if (wasOptimal) this.optimalPulls += 1;

    const trace: BanditStepTrace = {
      step: this.stepCount,
      algo: this.algo,
      selectedArm: armIndex,
      reward,
      optimalArm,
      wasOptimal,
      wasExploration: meta.wasExploration,
      regretDelta,
      cumulativeRegret: this.cumulativeRegret,
      randDraw: meta.randDraw,
      ucbScores: meta.ucbScores,
      thompsonSamples: meta.thompsonSamples,
      estimatesSnapshot: this.arms.map((a) => a.estimate),
    };
    this.lastTrace = trace;

    if (this.stepCount <= 200 || this.stepCount % 2 === 0) {
      this.history.push({
        step: this.stepCount,
        regret: this.cumulativeRegret,
        optimalRate: (this.optimalPulls / this.stepCount) * 100,
        avgReward: this.totalReward / this.stepCount,
      });
      if (this.history.length > 400) {
        this.history = this.history.filter((_, idx) => idx % 2 === 0 || idx === this.history.length - 1);
      }
    }

    return trace;
  }
}

export class BanditSimulation {
  trueProbs: number[];
  params: BanditParams;
  rng: SeededRNG;
  agents: Record<BanditAlgo, BanditAgent>;
  /** Tracks user's manual pulls so users can compete against the algorithms! */
  humanPulls = 0;
  humanReward = 0;
  humanRegret = 0;
  humanLastArm: number | null = null;
  humanLastReward: number | null = null;

  constructor(probs: number[] = DEFAULT_ARM_PROBS, params?: Partial<BanditParams>, seed = 42) {
    this.trueProbs = [...probs];
    this.params = {
      epsilon: 0.15,
      ucbC: 1.4,
      drifting: false,
      stepSize: 0,
      ...params,
    };
    this.rng = new SeededRNG(seed);
    this.agents = {
      'epsilon-greedy': new BanditAgent('epsilon-greedy', this.trueProbs.length),
      ucb1: new BanditAgent('ucb1', this.trueProbs.length),
      thompson: new BanditAgent('thompson', this.trueProbs.length),
    };
  }

  getOptimalArm(): number {
    let bestIdx = 0;
    for (let i = 1; i < this.trueProbs.length; i++) {
      if (this.trueProbs[i] > this.trueProbs[bestIdx]) bestIdx = i;
    }
    return bestIdx;
  }

  setParams(next: BanditParams): void {
    this.params = { ...next };
  }

  setArmProb(index: number, prob: number): void {
    if (index >= 0 && index < this.trueProbs.length) {
      this.trueProbs[index] = clamp(prob, 0.05, 0.95);
    }
  }

  randomizeProbs(): void {
    // Generate well-separated interesting probabilities so there's a clear best arm
    const base = [0.18, 0.34, 0.5, 0.64, 0.82];
    for (let i = base.length - 1; i > 0; i--) {
      const j = this.rng.nextInt(i + 1);
      [base[i], base[j]] = [base[j], base[i]];
    }
    this.trueProbs = base.map((p) => clamp(p + (this.rng.next() - 0.5) * 0.08, 0.1, 0.9));
  }

  /** Step all three algorithms in lockstep using common random numbers for fair comparison */
  stepAll(): Record<BanditAlgo, BanditStepTrace> {
    if (this.params.drifting) {
      for (let i = 0; i < this.trueProbs.length; i++) {
        this.trueProbs[i] = clamp(this.trueProbs[i] + this.rng.randn() * 0.018, 0.08, 0.92);
      }
    }

    // Draw one uniform outcome per arm so all algorithms see identical world randomness
    const armDraws = this.trueProbs.map((p) => (this.rng.next() < p ? 1 : 0));
    const traces = {} as Record<BanditAlgo, BanditStepTrace>;

    for (const algo of ['epsilon-greedy', 'ucb1', 'thompson'] as BanditAlgo[]) {
      const agent = this.agents[algo];
      const decision = agent.selectAction(this.params, this.rng);
      const reward = armDraws[decision.arm];
      traces[algo] = agent.update(decision.arm, reward, this.trueProbs, this.params, decision);
    }

    return traces;
  }

  /** Let the user manually pull an arm to play against the AI */
  manualPull(armIndex: number): { reward: number; optimalProb: number } {
    const prob = this.trueProbs[armIndex] ?? 0.5;
    const optimalProb = Math.max(...this.trueProbs);
    const reward = this.rng.next() < prob ? 1 : 0;
    this.humanPulls += 1;
    this.humanReward += reward;
    this.humanRegret += Math.max(0, optimalProb - prob);
    this.humanLastArm = armIndex;
    this.humanLastReward = reward;
    return { reward, optimalProb };
  }

  reset(keepProbs = true, seed?: number): void {
    if (seed !== undefined) this.rng = new SeededRNG(seed);
    if (!keepProbs) this.randomizeProbs();
    this.agents = {
      'epsilon-greedy': new BanditAgent('epsilon-greedy', this.trueProbs.length),
      ucb1: new BanditAgent('ucb1', this.trueProbs.length),
      thompson: new BanditAgent('thompson', this.trueProbs.length),
    };
    this.humanPulls = 0;
    this.humanReward = 0;
    this.humanRegret = 0;
    this.humanLastArm = null;
    this.humanLastReward = null;
  }
}
