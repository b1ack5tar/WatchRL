import { SeededRNG, argmaxRandomTie, clamp } from './math';

export type CellType = 'empty' | 'wall' | 'cliff' | 'mud' | 'goal' | 'gem' | 'start';

export type GridAction = 0 | 1 | 2 | 3; // 0: Up, 1: Right, 2: Down, 3: Left

export const ACTION_DELTAS: Record<GridAction, { dr: number; dc: number; name: string; symbol: string }> = {
  0: { dr: -1, dc: 0, name: 'Up', symbol: '↑' },
  1: { dr: 0, dc: 1, name: 'Right', symbol: '→' },
  2: { dr: 1, dc: 0, name: 'Down', symbol: '↓' },
  3: { dr: 0, dc: -1, name: 'Left', symbol: '←' },
};

export type GridAlgo = 'q-learning' | 'sarsa';
export type GridPresetId = 'cliff' | 'maze' | 'discount' | 'bridge';

export interface GridParams {
  alpha: number; // learning rate
  gamma: number; // discount factor
  epsilon: number; // exploration rate
  slipProb: number; // stochastic wind / slip probability
}

export interface GridCoord {
  r: number;
  c: number;
}

export interface GridStepTrace {
  step: number;
  episode: number;
  algo: GridAlgo;
  state: GridCoord;
  action: GridAction;
  actualAction: GridAction;
  slipped: boolean;
  reward: number;
  nextState: GridCoord;
  nextAction: GridAction | null;
  done: boolean;
  outcome: 'step' | 'goal' | 'gem' | 'cliff' | 'timeout';
  wasExploration: boolean;
  oldQ: number;
  nextValue: number;
  tdTarget: number;
  tdError: number;
  newQ: number;
  alpha: number;
  gamma: number;
  epsilon: number;
}

export interface GridEpisodeStat {
  episode: number;
  totalReward: number;
  steps: number;
  outcome: 'goal' | 'gem' | 'cliff' | 'timeout';
}

export interface GridPresetSpec {
  id: GridPresetId;
  rows: number;
  cols: number;
  defaultParams: Partial<GridParams>;
  cells: CellType[][];
}

function makeEmptyGrid(rows: number, cols: number): CellType[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => 'empty'));
}

export function createGridPreset(id: GridPresetId): GridPresetSpec {
  if (id === 'cliff') {
    const rows = 5;
    const cols = 10;
    const cells = makeEmptyGrid(rows, cols);
    cells[rows - 1][0] = 'start';
    cells[rows - 1][cols - 1] = 'goal';
    for (let c = 1; c < cols - 1; c++) {
      cells[rows - 1][c] = 'cliff';
    }
    return {
      id,
      rows,
      cols,
      defaultParams: { alpha: 0.25, gamma: 0.95, epsilon: 0.12, slipProb: 0 },
      cells,
    };
  }

  if (id === 'discount') {
    const rows = 5;
    const cols = 10;
    const cells = makeEmptyGrid(rows, cols);
    cells[2][4] = 'start';
    // Instant gratification: +12 Gem immediately west (1 step)
    cells[2][3] = 'gem';
    // Delayed gratification: endure -4 mud at (2,5) to reach +30 Grand Treasure at (2,6)
    // Crossover: -4 + 30*gamma = 12  ==>  gamma* = 0.533
    cells[2][5] = 'mud';
    cells[2][6] = 'goal';
    // Frame the test chamber cleanly so the choice is unmistakable
    for (const [r, c] of [
      [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7],
      [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 7],
      [2, 2], [2, 7],
    ]) {
      cells[r][c] = 'wall';
    }
    // Scenic outer corners with optional playground room if user breaks walls
    cells[0][4] = 'cliff';
    cells[4][4] = 'cliff';
    return {
      id,
      rows,
      cols,
      defaultParams: { alpha: 0.25, gamma: 0.95, epsilon: 0.2, slipProb: 0 },
      cells,
    };
  }

  if (id === 'bridge') {
    const rows = 6;
    const cols = 10;
    const cells = makeEmptyGrid(rows, cols);
    cells[3][0] = 'start';
    cells[3][9] = 'goal';
    // Dangerous narrow bridge in the middle flanked by cliffs
    for (let c = 2; c <= 7; c++) {
      cells[2][c] = 'cliff';
      cells[4][c] = 'cliff';
    }
    // Safe upper detour through mud
    for (let c = 2; c <= 7; c++) {
      cells[0][c] = 'mud';
    }
    cells[1][4] = 'wall';
    cells[1][5] = 'wall';
    cells[5][4] = 'gem';
    return {
      id,
      rows,
      cols,
      defaultParams: { alpha: 0.22, gamma: 0.95, epsilon: 0.12, slipProb: 0.15 },
      cells,
    };
  }

  // 'maze' — Rich treasure & trap maze with shortcuts
  const rows = 7;
  const cols = 10;
  const cells = makeEmptyGrid(rows, cols);
  cells[6][0] = 'start';
  cells[0][9] = 'goal';
  cells[5][6] = 'gem';
  const walls: [number, number][] = [
    [1, 1], [2, 1], [3, 1], [5, 1],
    [1, 3], [2, 3], [4, 3], [5, 3], [6, 3],
    [0, 5], [1, 5], [2, 5], [3, 5],
    [3, 7], [4, 7], [5, 7],
    [1, 7], [1, 8],
  ];
  for (const [r, c] of walls) cells[r][c] = 'wall';
  for (const [r, c] of [
    [4, 2],
    [3, 4],
    [2, 6],
    [4, 8],
  ]) {
    cells[r][c] = 'cliff';
  }
  for (const [r, c] of [
    [0, 2],
    [5, 4],
    [2, 8],
  ]) {
    cells[r][c] = 'mud';
  }
  return {
    id: 'maze',
    rows,
    cols,
    defaultParams: { alpha: 0.25, gamma: 0.95, epsilon: 0.15, slipProb: 0 },
    cells,
  };
}

export class GridWorldEnv {
  rows: number;
  cols: number;
  cells: CellType[][];
  start: GridCoord;

  constructor(spec: GridPresetSpec) {
    this.rows = spec.rows;
    this.cols = spec.cols;
    this.cells = spec.cells.map((row) => [...row]);
    this.start = this.findStart();
  }

  clone(): GridWorldEnv {
    return new GridWorldEnv({
      id: 'maze',
      rows: this.rows,
      cols: this.cols,
      defaultParams: {},
      cells: this.cells.map((r) => [...r]),
    });
  }

  findStart(): GridCoord {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.cells[r][c] === 'start') return { r, c };
      }
    }
    return { r: this.rows - 1, c: 0 };
  }

  setCell(r: number, c: number, type: CellType): void {
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return;
    if (type === 'start') {
      // Only one start cell
      for (let rr = 0; rr < this.rows; rr++) {
        for (let cc = 0; cc < this.cols; cc++) {
          if (this.cells[rr][cc] === 'start') this.cells[rr][cc] = 'empty';
        }
      }
      this.cells[r][c] = 'start';
      this.start = { r, c };
      return;
    }
    // Don't erase the sole start cell directly without moving it
    if (this.cells[r][c] === 'start') return;
    this.cells[r][c] = type;
  }

  step(
    state: GridCoord,
    action: GridAction,
    slipProb: number,
    rng: SeededRNG,
  ): {
    nextState: GridCoord;
    reward: number;
    done: boolean;
    outcome: 'step' | 'goal' | 'gem' | 'cliff';
    actualAction: GridAction;
    slipped: boolean;
  } {
    let actualAction: GridAction = action;
    let slipped = false;
    if (slipProb > 0 && rng.next() < slipProb) {
      // Slip sideways (90 degrees left or right)
      const turn = rng.next() < 0.5 ? 1 : 3;
      actualAction = ((action + turn) % 4) as GridAction;
      slipped = true;
    }

    const delta = ACTION_DELTAS[actualAction];
    const nr = state.r + delta.dr;
    const nc = state.c + delta.dc;

    let nextState = { r: state.r, c: state.c };
    if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols && this.cells[nr][nc] !== 'wall') {
      nextState = { r: nr, c: nc };
    }

    const cell = this.cells[nextState.r][nextState.c];
    if (cell === 'goal') {
      return { nextState, reward: 30, done: true, outcome: 'goal', actualAction, slipped };
    }
    if (cell === 'gem') {
      return { nextState, reward: 12, done: true, outcome: 'gem', actualAction, slipped };
    }
    if (cell === 'cliff') {
      return { nextState, reward: -100, done: true, outcome: 'cliff', actualAction, slipped };
    }
    if (cell === 'mud') {
      return { nextState, reward: -4, done: false, outcome: 'step', actualAction, slipped };
    }
    return { nextState, reward: -1, done: false, outcome: 'step', actualAction, slipped };
  }
}

export class GridAgent {
  readonly algo: GridAlgo;
  rows: number;
  cols: number;
  /** Q-table indexed by [r * cols + c][action] */
  qTable: number[][];
  visitCounts: number[];
  /** Signed recent TD error pulse per cell for ripple visualization */
  tdPulses: number[];
  agentPos: GridCoord;
  pendingSarsaAction: GridAction | null = null;
  pendingSarsaWasExplore = false;

  episode = 1;
  totalSteps = 0;
  episodeSteps = 0;
  episodeReturn = 0;
  maxStepsPerEpisode: number;
  trail: GridCoord[] = [];
  lastTrace: GridStepTrace | null = null;
  episodeHistory: GridEpisodeStat[] = [];
  rng: SeededRNG;

  constructor(algo: GridAlgo, env: GridWorldEnv, seed = 101) {
    this.algo = algo;
    this.rows = env.rows;
    this.cols = env.cols;
    this.maxStepsPerEpisode = Math.max(80, env.rows * env.cols * 3);
    this.qTable = Array.from({ length: env.rows * env.cols }, () => [0, 0, 0, 0]);
    this.visitCounts = new Array<number>(env.rows * env.cols).fill(0);
    this.tdPulses = new Array<number>(env.rows * env.cols).fill(0);
    this.agentPos = { ...env.start };
    this.trail = [{ ...env.start }];
    this.rng = new SeededRNG(seed);
  }

  idx(r: number, c: number): number {
    return r * this.cols + c;
  }

  getQ(r: number, c: number): number[] {
    return this.qTable[this.idx(r, c)];
  }

  getStateValue(r: number, c: number): number {
    const q = this.getQ(r, c);
    return Math.max(q[0], q[1], q[2], q[3]);
  }

  getBestAction(r: number, c: number): GridAction | null {
    const q = this.getQ(r, c);
    const maxQ = Math.max(q[0], q[1], q[2], q[3]);
    const minQ = Math.min(q[0], q[1], q[2], q[3]);
    if (Math.abs(maxQ - minQ) < 1e-6 && Math.abs(maxQ) < 1e-6) return null;
    let best: GridAction = 0;
    for (let a = 1; a < 4; a++) {
      if (q[a] > q[best]) best = a as GridAction;
    }
    return best;
  }

  private selectEpsilonGreedy(state: GridCoord, epsilon: number): { action: GridAction; wasExploration: boolean } {
    if (this.rng.next() < epsilon) {
      return { action: this.rng.nextInt(4) as GridAction, wasExploration: true };
    }
    const q = this.getQ(state.r, state.c);
    return { action: argmaxRandomTie(q, this.rng) as GridAction, wasExploration: false };
  }

  decayPulses(factor = 0.88): void {
    for (let i = 0; i < this.tdPulses.length; i++) {
      if (Math.abs(this.tdPulses[i]) < 0.01) {
        this.tdPulses[i] = 0;
      } else {
        this.tdPulses[i] *= factor;
      }
    }
  }

  /** Execute one (s, a, r, s') transition and update Q-table */
  step(env: GridWorldEnv, params: GridParams): GridStepTrace {
    // Decay visual pulses slightly each step
    this.decayPulses(0.92);

    // Ensure agent isn't stuck inside a wall painted by user
    if (env.cells[this.agentPos.r]?.[this.agentPos.c] === 'wall') {
      this.agentPos = { ...env.start };
      this.trail = [{ ...env.start }];
      this.pendingSarsaAction = null;
    }

    const state = { ...this.agentPos };
    let action: GridAction;
    let wasExploration: boolean;

    if (this.algo === 'sarsa' && this.pendingSarsaAction !== null) {
      action = this.pendingSarsaAction;
      wasExploration = this.pendingSarsaWasExplore;
    } else {
      const choice = this.selectEpsilonGreedy(state, params.epsilon);
      action = choice.action;
      wasExploration = choice.wasExploration;
    }

    const result = env.step(state, action, params.slipProb, this.rng);
    this.totalSteps += 1;
    this.episodeSteps += 1;
    this.episodeReturn += result.reward;
    this.visitCounts[this.idx(state.r, state.c)] += 1;

    const timedOut = !result.done && this.episodeSteps >= this.maxStepsPerEpisode;
    const isTerminal = result.done;
    const episodeEnded = isTerminal || timedOut;

    const qState = this.getQ(state.r, state.c);
    const oldQ = qState[action];

    let nextValue = 0;
    let nextAction: GridAction | null = null;
    let nextExplore = false;

    if (!isTerminal) {
      if (this.algo === 'q-learning') {
        const qNext = this.getQ(result.nextState.r, result.nextState.c);
        nextValue = Math.max(qNext[0], qNext[1], qNext[2], qNext[3]);
      } else {
        // SARSA: on-policy bootstrap from the actually chosen next action
        const nextChoice = this.selectEpsilonGreedy(result.nextState, params.epsilon);
        nextAction = nextChoice.action;
        nextExplore = nextChoice.wasExploration;
        nextValue = this.getQ(result.nextState.r, result.nextState.c)[nextAction];
      }
    }

    const tdTarget = result.reward + (isTerminal ? 0 : params.gamma * nextValue);
    const tdError = tdTarget - oldQ;
    const newQ = oldQ + params.alpha * tdError;
    qState[action] = newQ;

    // Store normalized pulse in [-1, 1] for glowing TD-error ripples
    this.tdPulses[this.idx(state.r, state.c)] = clamp(tdError / 12, -1, 1);

    const trace: GridStepTrace = {
      step: this.totalSteps,
      episode: this.episode,
      algo: this.algo,
      state,
      action,
      actualAction: result.actualAction,
      slipped: result.slipped,
      reward: result.reward,
      nextState: result.nextState,
      nextAction,
      done: episodeEnded,
      outcome: timedOut ? 'timeout' : result.outcome,
      wasExploration,
      oldQ,
      nextValue,
      tdTarget,
      tdError,
      newQ,
      alpha: params.alpha,
      gamma: params.gamma,
      epsilon: params.epsilon,
    };
    this.lastTrace = trace;

    if (episodeEnded) {
      this.episodeHistory.push({
        episode: this.episode,
        totalReward: this.episodeReturn,
        steps: this.episodeSteps,
        outcome: timedOut ? 'timeout' : (result.outcome as 'goal' | 'gem' | 'cliff'),
      });
      if (this.episodeHistory.length > 500) {
        this.episodeHistory = this.episodeHistory.filter(
          (_, i) => i % 2 === 0 || i === this.episodeHistory.length - 1,
        );
      }
      this.episode += 1;
      this.episodeSteps = 0;
      this.episodeReturn = 0;
      this.agentPos = { ...env.start };
      this.trail = [{ ...env.start }];
      this.pendingSarsaAction = null;
      this.pendingSarsaWasExplore = false;
    } else {
      this.agentPos = { ...result.nextState };
      this.trail.push({ ...result.nextState });
      if (this.trail.length > 32) this.trail.shift();
      if (this.algo === 'sarsa') {
        this.pendingSarsaAction = nextAction;
        this.pendingSarsaWasExplore = nextExplore;
      }
    }

    return trace;
  }

  /** Run N complete episodes rapidly (for "+100 Episodes" fast-forward button) */
  trainEpisodes(env: GridWorldEnv, params: GridParams, count: number): void {
    const startEp = this.episode;
    let safety = 0;
    const maxTotalSteps = count * this.maxStepsPerEpisode;
    while (this.episode < startEp + count && safety < maxTotalSteps) {
      this.step(env, params);
      safety += 1;
    }
  }

  /** Extract deterministic greedy trajectory from Start (for verifying & drawing learned path!) */
  getGreedyPath(env: GridWorldEnv, maxLen = 60): GridCoord[] {
    const path: GridCoord[] = [{ ...env.start }];
    const visited = new Set<string>([`${env.start.r},${env.start.c}`]);
    let cur = { ...env.start };

    for (let i = 0; i < maxLen; i++) {
      const best = this.getBestAction(cur.r, cur.c);
      if (best === null) break;
      const d = ACTION_DELTAS[best];
      const nr = cur.r + d.dr;
      const nc = cur.c + d.dc;
      if (nr < 0 || nr >= this.rows || nc < 0 || nc >= this.cols) break;
      if (env.cells[nr][nc] === 'wall') break;
      cur = { r: nr, c: nc };
      path.push(cur);
      const cell = env.cells[nr][nc];
      if (cell === 'goal' || cell === 'gem' || cell === 'cliff') break;
      const key = `${nr},${nc}`;
      if (visited.has(key)) break;
      visited.add(key);
    }
    return path;
  }

  reset(env: GridWorldEnv, seed?: number): void {
    if (seed !== undefined) this.rng = new SeededRNG(seed);
    this.rows = env.rows;
    this.cols = env.cols;
    this.maxStepsPerEpisode = Math.max(80, env.rows * env.cols * 3);
    this.qTable = Array.from({ length: env.rows * env.cols }, () => [0, 0, 0, 0]);
    this.visitCounts = new Array<number>(env.rows * env.cols).fill(0);
    this.tdPulses = new Array<number>(env.rows * env.cols).fill(0);
    this.agentPos = { ...env.start };
    this.trail = [{ ...env.start }];
    this.pendingSarsaAction = null;
    this.pendingSarsaWasExplore = false;
    this.episode = 1;
    this.totalSteps = 0;
    this.episodeSteps = 0;
    this.episodeReturn = 0;
    this.lastTrace = null;
    this.episodeHistory = [];
  }
}
