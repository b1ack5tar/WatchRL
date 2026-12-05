/**
 * Mathematical and probabilistic primitives for WatchRL.
 * Uses deterministic seeded PRNG so experiments can be replayed cleanly.
 */

export class SeededRNG {
  private state: number;

  constructor(seed: number = 42) {
    this.state = seed >>> 0 || 1;
  }

  /** Uniform float in [0, 1) using Mulberry32 */
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Integer in [0, maxExclusive) */
  nextInt(maxExclusive: number): number {
    return Math.floor(this.next() * maxExclusive);
  }

  /** Standard normal N(0, 1) via Box-Muller */
  randn(): number {
    let u = 0;
    let v = 0;
    while (u === 0) u = this.next();
    while (v === 0) v = this.next();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  /** Sample from Gamma(shape, 1) using Marsaglia & Tsang's method */
  sampleGamma(shape: number): number {
    if (shape < 1) {
      const u = Math.max(1e-12, this.next());
      return this.sampleGamma(shape + 1) * Math.pow(u, 1 / shape);
    }
    const d = shape - 1 / 3;
    const c = 1 / Math.sqrt(9 * d);
    while (true) {
      let x = this.randn();
      let v = 1 + c * x;
      while (v <= 0) {
        x = this.randn();
        v = 1 + c * x;
      }
      v = v * v * v;
      const u = this.next();
      if (u < 1 - 0.0331 * x * x * x * x) return d * v;
      if (Math.log(Math.max(1e-12, u)) < 0.5 * x * x + d * (1 - v + Math.log(v))) {
        return d * v;
      }
    }
  }

  /** Exact sample from Beta(alpha, beta) */
  sampleBeta(alpha: number, beta: number): number {
    const x = this.sampleGamma(Math.max(0.01, alpha));
    const y = this.sampleGamma(Math.max(0.01, beta));
    const sum = x + y;
    return sum > 0 ? x / sum : 0.5;
  }
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function softmax(logits: number[], temperature: number = 1): number[] {
  const t = Math.max(1e-6, temperature);
  let maxVal = -Infinity;
  for (let i = 0; i < logits.length; i++) {
    const scaled = logits[i] / t;
    if (scaled > maxVal) maxVal = scaled;
  }
  const exps = new Array<number>(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const e = Math.exp(logits[i] / t - maxVal);
    exps[i] = e;
    sum += e;
  }
  for (let i = 0; i < logits.length; i++) {
    exps[i] /= sum;
  }
  return exps;
}

/** Argmax with random tie-breaking so equal estimates don't bias action 0 */
export function argmaxRandomTie(values: number[], rng: SeededRNG): number {
  let maxVal = -Infinity;
  const ties: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v > maxVal + 1e-12) {
      maxVal = v;
      ties.length = 0;
      ties.push(i);
    } else if (Math.abs(v - maxVal) <= 1e-12) {
      ties.push(i);
    }
  }
  if (ties.length === 0) return 0;
  return ties[rng.nextInt(ties.length)];
}

/** Lanczos approximation for ln(Gamma(z)) */
export function logGamma(z: number): number {
  const p = [
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  z -= 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i++) {
    x += p[i] / (z + i + 1);
  }
  const t = z + p.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/** Exact Beta probability density function at x in (0, 1) */
export function betaPdf(x: number, alpha: number, beta: number): number {
  if (x <= 0.001 || x >= 0.999) {
    if (alpha === 1 && beta === 1) return 1;
    return 0;
  }
  const logB = logGamma(alpha) + logGamma(beta) - logGamma(alpha + beta);
  const logVal = (alpha - 1) * Math.log(x) + (beta - 1) * Math.log(1 - x) - logB;
  const val = Math.exp(logVal);
  return Number.isFinite(val) ? val : 0;
}

/** Moving average over the tail of an array */
export function movingAverage(values: number[], window: number): number[] {
  const result = new Array<number>(values.length);
  let running = 0;
  for (let i = 0; i < values.length; i++) {
    running += values[i];
    if (i >= window) running -= values[i - window];
    result[i] = running / Math.min(i + 1, window);
  }
  return result;
}
