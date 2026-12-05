import {
  CARTPOLE_CONSTANTS,
  CartPoleEnv,
  type CartPoleAction,
  type CartPoleState,
} from './cartpole';
import { SeededRNG, clamp, softmax } from './math';
import { MLP, type ForwardTrace, type NetworkSnapshot } from './neural';

export type CartPoleAlgo = 'policy-gradient' | 'dqn';

export interface CartPoleParams {
  learningRate: number;
  gamma: number;
  /** Policy entropy coefficient (PG) or exploration epsilon floor/override (DQN) */
  exploration: number;
  autoDecayEpsilon: boolean;
}

export interface CartPoleEpisodeStat {
  episode: number;
  steps: number;
  loss: number;
  entropy: number;
  epsilon: number;
}

export interface CartPoleBrainTelemetry {
  algo: CartPoleAlgo;
  episode: number;
  totalSteps: number;
  currentEpSteps: number;
  bestSteps: number;
  avgLast20: number;
  state: CartPoleState;
  normalizedInput: number[];
  action: CartPoleAction;
  wasExploration: boolean;
  /** Output probabilities [Left, Right] for Policy Gradient, or softmax-scaled preference for DQN */
  actionProbs: [number, number];
  /** Raw Q-values [Q_left, Q_right] for DQN, or raw logits for PG */
  rawOutputs: [number, number];
  /** Estimated state value V(s) (from Critic in PG or max Q in DQN) */
  stateValue: number;
  entropy: number;
  currentEpsilon: number;
  replaySize: number;
  replayCapacity: number;
  lastLoss: number;
  network: NetworkSnapshot;
  lastImpulse: number;
}

interface PGExperience {
  actorTrace: ForwardTrace;
  criticTrace: ForwardTrace;
  probs: number[];
  action: CartPoleAction;
  reward: number;
}

interface ReplayTransition {
  s: number[];
  a: CartPoleAction;
  r: number;
  sNext: number[];
  terminated: boolean;
}

/**
 * Unified Deep RL Trainer for CartPole supporting:
 * 1. Policy Gradient (REINFORCE with Learned Value Baseline & Entropy Bonus)
 * 2. Double DQN (Experience Replay + Polyak Soft Target Network + Huber Loss)
 */
export class CartPoleTrainer {
  algo: CartPoleAlgo;
  params: CartPoleParams;
  rng: SeededRNG;
  env: CartPoleEnv;

  // Policy Gradient networks
  private actorNet!: MLP;
  private criticNet!: MLP;
  private pgTrajectory: PGExperience[] = [];

  // Double DQN networks & replay buffer
  private qOnline!: MLP;
  private qTarget!: MLP;
  private replayBuffer: ReplayTransition[] = [];
  private replayCursor = 0;
  readonly replayCapacity = 4000;
  private dqnEpsilon = 0.9;

  // Telemetry & stats
  episode = 1;
  totalSteps = 0;
  bestSteps = 0;
  lastLoss = 0;
  lastTelemetry!: CartPoleBrainTelemetry;
  episodeHistory: CartPoleEpisodeStat[] = [];

  constructor(algo: CartPoleAlgo = 'policy-gradient', params?: Partial<CartPoleParams>, seed = 7) {
    this.algo = algo;
    this.params = {
      learningRate: algo === 'policy-gradient' ? 0.014 : 0.004,
      gamma: 0.99,
      exploration: algo === 'policy-gradient' ? 0.015 : 0.12,
      autoDecayEpsilon: true,
      ...params,
    };
    this.rng = new SeededRNG(seed);
    this.env = new CartPoleEnv(this.rng);
    this.initNetworks();
    this.captureInitialTelemetry();
  }

  private initNetworks(): void {
    this.actorNet = new MLP(
      [
        { inDim: 4, outDim: 12, activation: 'tanh' },
        { inDim: 12, outDim: 2, activation: 'linear' },
      ],
      this.rng,
    );
    this.criticNet = new MLP(
      [
        { inDim: 4, outDim: 12, activation: 'tanh' },
        { inDim: 12, outDim: 1, activation: 'linear' },
      ],
      this.rng,
    );
    this.qOnline = new MLP(
      [
        { inDim: 4, outDim: 16, activation: 'tanh' },
        { inDim: 16, outDim: 2, activation: 'linear' },
      ],
      this.rng,
    );
    this.qTarget = new MLP(
      [
        { inDim: 4, outDim: 16, activation: 'tanh' },
        { inDim: 16, outDim: 2, activation: 'linear' },
      ],
      this.rng,
    );
    this.qTarget.copyFrom(this.qOnline);
    this.pgTrajectory = [];
    this.replayBuffer = [];
    this.replayCursor = 0;
    this.dqnEpsilon = 0.9;
  }

  private captureInitialTelemetry(): void {
    const input = this.env.getNormalizedState();
    const net = this.algo === 'policy-gradient' ? this.actorNet : this.qOnline;
    const trace = net.forward(input);
    const probs = softmax(trace.output, 1);
    const entropy = -(probs[0] * Math.log(probs[0] + 1e-9) + probs[1] * Math.log(probs[1] + 1e-9));
    this.lastTelemetry = {
      algo: this.algo,
      episode: this.episode,
      totalSteps: this.totalSteps,
      currentEpSteps: this.env.steps,
      bestSteps: this.bestSteps,
      avgLast20: 0,
      state: { ...this.env.state },
      normalizedInput: input,
      action: 1,
      wasExploration: false,
      actionProbs: [probs[0], probs[1]],
      rawOutputs: [trace.output[0], trace.output[1]],
      stateValue: this.algo === 'policy-gradient' ? this.criticNet.forward(input).output[0] : Math.max(trace.output[0], trace.output[1]),
      entropy,
      currentEpsilon: this.getEffectiveEpsilon(),
      replaySize: this.replayBuffer.length,
      replayCapacity: this.replayCapacity,
      lastLoss: this.lastLoss,
      network: net.snapshot(trace),
      lastImpulse: this.env.lastImpulse,
    };
  }

  getEffectiveEpsilon(): number {
    if (this.algo === 'policy-gradient') return this.params.exploration;
    return this.params.autoDecayEpsilon ? this.dqnEpsilon : this.params.exploration;
  }

  getAvgLast20(): number {
    const n = Math.min(20, this.episodeHistory.length);
    if (n === 0) return 0;
    let sum = 0;
    for (let i = this.episodeHistory.length - n; i < this.episodeHistory.length; i++) {
      sum += this.episodeHistory[i].steps;
    }
    return sum / n;
  }

  setParams(next: CartPoleParams): void {
    this.params = { ...next };
  }

  applyPoke(direction: -1 | 1): void {
    this.env.applyImpulse(direction, 0.75);
    this.lastTelemetry = {
      ...this.lastTelemetry,
      state: { ...this.env.state },
      lastImpulse: this.env.lastImpulse,
    };
  }

  /** Execute one physics + learning step */
  step(training = true): CartPoleBrainTelemetry {
    const sNorm = this.env.getNormalizedState();
    let action: CartPoleAction;
    let wasExploration = false;
    let rawOutputs: [number, number];
    let actionProbs: [number, number];
    let stateValue: number;
    let entropy: number;
    let netSnapshot: NetworkSnapshot;

    if (this.algo === 'policy-gradient') {
      const actorTrace = this.actorNet.forward(sNorm);
      const criticTrace = this.criticNet.forward(sNorm);
      const probs = softmax(actorTrace.output, 1);
      const r = this.rng.next();
      action = r < probs[0] ? 0 : 1;
      const greedy: CartPoleAction = probs[0] >= probs[1] ? 0 : 1;
      wasExploration = action !== greedy;
      rawOutputs = [actorTrace.output[0], actorTrace.output[1]];
      actionProbs = [probs[0], probs[1]];
      stateValue = criticTrace.output[0];
      entropy = -(probs[0] * Math.log(probs[0] + 1e-9) + probs[1] * Math.log(probs[1] + 1e-9));
      netSnapshot = this.actorNet.snapshot(actorTrace);

      const stepRes = this.env.step(action);
      this.totalSteps += 1;

      if (training) {
        this.pgTrajectory.push({
          actorTrace,
          criticTrace,
          probs,
          action,
          reward: stepRes.reward,
        });
      }

      if (stepRes.done) {
        const survived = this.env.steps;
        if (survived > this.bestSteps) this.bestSteps = survived;
        if (training && this.pgTrajectory.length > 0) {
          this.updatePolicyGradient();
        }
        this.recordEpisodeEnd(survived, entropy);
        this.env.reset(this.rng);
      }
    } else {
      // Double DQN
      const qTrace = this.qOnline.forward(sNorm);
      const qVals = qTrace.output;
      const eps = training ? this.getEffectiveEpsilon() : 0.0;
      const greedy: CartPoleAction = qVals[0] >= qVals[1] ? 0 : 1;
      if (this.rng.next() < eps) {
        action = this.rng.next() < 0.5 ? 0 : 1;
        wasExploration = action !== greedy;
      } else {
        action = greedy;
        wasExploration = false;
      }

      const probs = softmax(qVals, 1.0);
      rawOutputs = [qVals[0], qVals[1]];
      actionProbs = [probs[0], probs[1]];
      stateValue = Math.max(qVals[0], qVals[1]);
      entropy = -(probs[0] * Math.log(probs[0] + 1e-9) + probs[1] * Math.log(probs[1] + 1e-9));
      netSnapshot = this.qOnline.snapshot(qTrace);

      const stepRes = this.env.step(action);
      const sNextNorm = this.env.getNormalizedState();
      this.totalSteps += 1;

      if (training) {
        this.pushReplay({
          s: sNorm,
          a: action,
          r: stepRes.reward,
          sNext: sNextNorm,
          terminated: stepRes.terminated,
        });
        if (this.replayBuffer.length >= 64) {
          this.trainDQNBatch(32);
        }
      }

      if (stepRes.done) {
        const survived = this.env.steps;
        if (survived > this.bestSteps) this.bestSteps = survived;
        if (training && this.params.autoDecayEpsilon) {
          this.dqnEpsilon = Math.max(0.02, this.dqnEpsilon * 0.965);
        }
        this.recordEpisodeEnd(survived, entropy);
        this.env.reset(this.rng);
      }
    }

    this.lastTelemetry = {
      algo: this.algo,
      episode: this.episode,
      totalSteps: this.totalSteps,
      currentEpSteps: this.env.steps,
      bestSteps: this.bestSteps,
      avgLast20: this.getAvgLast20(),
      state: { ...this.env.state },
      normalizedInput: sNorm,
      action,
      wasExploration,
      actionProbs,
      rawOutputs,
      stateValue,
      entropy,
      currentEpsilon: this.getEffectiveEpsilon(),
      replaySize: this.replayBuffer.length,
      replayCapacity: this.replayCapacity,
      lastLoss: this.lastLoss,
      network: netSnapshot,
      lastImpulse: this.env.lastImpulse,
    };

    return this.lastTelemetry;
  }

  private recordEpisodeEnd(steps: number, entropy: number): void {
    this.episodeHistory.push({
      episode: this.episode,
      steps,
      loss: this.lastLoss,
      entropy,
      epsilon: this.getEffectiveEpsilon(),
    });
    if (this.episodeHistory.length > 400) {
      this.episodeHistory = this.episodeHistory.filter(
        (_, i) => i % 2 === 0 || i === this.episodeHistory.length - 1,
      );
    }
    this.episode += 1;
  }

  private updatePolicyGradient(): void {
    const T = this.pgTrajectory.length;
    const returns = new Array<number>(T);
    let G = 0;
    for (let t = T - 1; t >= 0; t--) {
      G = this.pgTrajectory[t].reward + this.params.gamma * G;
      returns[t] = G;
    }

    // Advantages A_t = G_t - V(s_t)
    const advantages = new Array<number>(T);
    let meanAdv = 0;
    for (let t = 0; t < T; t++) {
      const v = this.pgTrajectory[t].criticTrace.output[0];
      advantages[t] = returns[t] - v;
      meanAdv += advantages[t];
    }
    meanAdv /= T;
    let varAdv = 0;
    for (let t = 0; t < T; t++) {
      const diff = advantages[t] - meanAdv;
      varAdv += diff * diff;
    }
    const stdAdv = Math.sqrt(varAdv / T) + 1e-8;

    this.actorNet.zeroGrad();
    this.criticNet.zeroGrad();

    let totalLoss = 0;
    const entCoeff = this.params.exploration;

    for (let t = 0; t < T; t++) {
      const exp = this.pgTrajectory[t];
      const normAdv = (advantages[t] - meanAdv) / stdAdv;
      const p0 = clamp(exp.probs[0], 1e-7, 1 - 1e-7);
      const p1 = clamp(exp.probs[1], 1e-7, 1 - 1e-7);
      const entropy = -(p0 * Math.log(p0) + p1 * Math.log(p1));

      // Actor gradient w.r.t logits: (p_i - 1[i=a]) * normAdv + entCoeff * p_i * (log p_i + H)
      const dLogits = [
        (p0 - (exp.action === 0 ? 1 : 0)) * normAdv + entCoeff * p0 * (Math.log(p0) + entropy),
        (p1 - (exp.action === 1 ? 1 : 0)) * normAdv + entCoeff * p1 * (Math.log(p1) + entropy),
      ];
      this.actorNet.backward(exp.actorTrace, dLogits);

      // Critic MSE gradient: (V(s) - G_t)
      const vErr = exp.criticTrace.output[0] - returns[t];
      this.criticNet.backward(exp.criticTrace, [clamp(vErr, -10, 10)]);

      const chosenP = exp.action === 0 ? p0 : p1;
      totalLoss += -Math.log(chosenP) * normAdv + 0.25 * Math.min(100, vErr * vErr);
    }

    this.lastLoss = totalLoss / T;
    this.actorNet.stepAdam(this.params.learningRate, T, 2.0);
    this.criticNet.stepAdam(this.params.learningRate * 1.6, T, 5.0);
    this.pgTrajectory = [];
  }

  private pushReplay(item: ReplayTransition): void {
    if (this.replayBuffer.length < this.replayCapacity) {
      this.replayBuffer.push(item);
    } else {
      this.replayBuffer[this.replayCursor] = item;
      this.replayCursor = (this.replayCursor + 1) % this.replayCapacity;
    }
  }

  private trainDQNBatch(batchSize: number): void {
    const n = this.replayBuffer.length;
    this.qOnline.zeroGrad();
    let batchLoss = 0;

    for (let i = 0; i < batchSize; i++) {
      const tr = this.replayBuffer[this.rng.nextInt(n)];
      const qTrace = this.qOnline.forward(tr.s);
      let target = tr.r;
      if (!tr.terminated) {
        // Double DQN: select best action with online net, evaluate with target net
        const nextOnline = this.qOnline.forward(tr.sNext).output;
        const bestNextA = nextOnline[0] >= nextOnline[1] ? 0 : 1;
        const nextTarget = this.qTarget.forward(tr.sNext).output;
        target = tr.r + this.params.gamma * nextTarget[bestNextA];
      }

      const pred = qTrace.output[tr.a];
      const err = pred - target;
      // Smooth L1 / Huber loss gradient
      const dQ = clamp(err, -1.0, 1.0);
      batchLoss += Math.abs(err) <= 1.0 ? 0.5 * err * err : Math.abs(err) - 0.5;

      const dOut = [0, 0];
      dOut[tr.a] = dQ;
      this.qOnline.backward(qTrace, dOut);
    }

    this.lastLoss = batchLoss / batchSize;
    this.qOnline.stepAdam(this.params.learningRate, batchSize, 5.0);
    // Soft Polyak target update
    this.qTarget.softUpdateFrom(this.qOnline, 0.015);
  }

  /** Fast-forward N complete episodes (e.g. "+25 Episodes" turbo button) */
  trainEpisodes(count: number): CartPoleBrainTelemetry {
    const targetEp = this.episode + count;
    let guard = 0;
    const maxTotalSteps = count * (CARTPOLE_CONSTANTS.maxSteps + 5);
    while (this.episode < targetEp && guard < maxTotalSteps) {
      this.step(true);
      guard += 1;
    }
    return this.lastTelemetry;
  }

  reset(algo?: CartPoleAlgo, seed?: number): void {
    if (algo) {
      this.algo = algo;
      this.params = {
        learningRate: algo === 'policy-gradient' ? 0.014 : 0.004,
        gamma: 0.99,
        exploration: algo === 'policy-gradient' ? 0.015 : 0.12,
        autoDecayEpsilon: true,
      };
    }
    if (seed !== undefined) this.rng = new SeededRNG(seed);
    this.episode = 1;
    this.totalSteps = 0;
    this.bestSteps = 0;
    this.lastLoss = 0;
    this.episodeHistory = [];
    this.env.reset(this.rng);
    this.initNetworks();
    this.captureInitialTelemetry();
  }
}
