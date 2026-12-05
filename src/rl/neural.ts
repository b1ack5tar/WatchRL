import { SeededRNG } from './math';

export type ActivationType = 'tanh' | 'relu' | 'linear';

export interface LayerSpec {
  inDim: number;
  outDim: number;
  activation: ActivationType;
}

export interface ForwardTrace {
  /** Activations for each layer: activations[0] = input, activations[L] = output */
  activations: number[][];
  /** Pre-activations z for each linear layer */
  preActivations: number[][];
  output: number[];
}

export interface NetworkSnapshot {
  layerSizes: number[];
  activations: number[][];
  /** weights[layer][outIdx][inIdx] */
  weights: number[][][];
}

interface DenseLayer {
  inDim: number;
  outDim: number;
  activation: ActivationType;
  w: Float64Array; // [outDim * inDim]
  b: Float64Array; // [outDim]
  // Gradient accumulators
  gw: Float64Array;
  gb: Float64Array;
  // Adam moments
  mw: Float64Array;
  vw: Float64Array;
  mb: Float64Array;
  vb: Float64Array;
}

/**
 * Lightweight, zero-dependency Multi-Layer Perceptron with Adam optimizer,
 * gradient norm clipping, and full forward trace for Glass-Box visualization.
 */
export class MLP {
  readonly layers: DenseLayer[];
  private adamStep = 0;

  constructor(specs: LayerSpec[], rng: SeededRNG) {
    this.layers = specs.map((spec) => {
      const size = spec.outDim * spec.inDim;
      const w = new Float64Array(size);
      const b = new Float64Array(spec.outDim);
      // Xavier / Glorot initialization (scaled gently for output layer)
      const scale =
        spec.activation === 'linear'
          ? Math.sqrt(1 / (spec.inDim + spec.outDim))
          : Math.sqrt(2 / (spec.inDim + spec.outDim));
      for (let i = 0; i < size; i++) {
        w[i] = rng.randn() * scale;
      }
      return {
        inDim: spec.inDim,
        outDim: spec.outDim,
        activation: spec.activation,
        w,
        b,
        gw: new Float64Array(size),
        gb: new Float64Array(spec.outDim),
        mw: new Float64Array(size),
        vw: new Float64Array(size),
        mb: new Float64Array(spec.outDim),
        vb: new Float64Array(spec.outDim),
      };
    });
  }

  forward(input: number[]): ForwardTrace {
    const activations: number[][] = [input.slice()];
    const preActivations: number[][] = [];
    let current = input;

    for (let l = 0; l < this.layers.length; l++) {
      const layer = this.layers[l];
      const z = new Array<number>(layer.outDim);
      const a = new Array<number>(layer.outDim);
      for (let o = 0; o < layer.outDim; o++) {
        let sum = layer.b[o];
        const rowOffset = o * layer.inDim;
        for (let i = 0; i < layer.inDim; i++) {
          sum += layer.w[rowOffset + i] * current[i];
        }
        z[o] = sum;
        if (layer.activation === 'tanh') {
          a[o] = Math.tanh(sum);
        } else if (layer.activation === 'relu') {
          a[o] = sum > 0 ? sum : 0;
        } else {
          a[o] = sum;
        }
      }
      preActivations.push(z);
      activations.push(a);
      current = a;
    }

    return { activations, preActivations, output: current };
  }

  zeroGrad(): void {
    for (const layer of this.layers) {
      layer.gw.fill(0);
      layer.gb.fill(0);
    }
  }

  /**
   * Backpropagate dLoss/dOutput and accumulate into gw/gb.
   */
  backward(trace: ForwardTrace, dOutput: number[]): void {
    let delta = dOutput;
    for (let l = this.layers.length - 1; l >= 0; l--) {
      const layer = this.layers[l];
      const z = trace.preActivations[l];
      const aPrev = trace.activations[l];
      const aCur = trace.activations[l + 1];

      const dZ = new Array<number>(layer.outDim);
      for (let o = 0; o < layer.outDim; o++) {
        let deriv = 1;
        if (layer.activation === 'tanh') {
          deriv = 1 - aCur[o] * aCur[o];
        } else if (layer.activation === 'relu') {
          deriv = z[o] > 0 ? 1 : 0;
        }
        dZ[o] = delta[o] * deriv;
        layer.gb[o] += dZ[o];
        const rowOffset = o * layer.inDim;
        for (let i = 0; i < layer.inDim; i++) {
          layer.gw[rowOffset + i] += dZ[o] * aPrev[i];
        }
      }

      if (l > 0) {
        const dPrev = new Array<number>(layer.inDim).fill(0);
        for (let o = 0; o < layer.outDim; o++) {
          const rowOffset = o * layer.inDim;
          const dzo = dZ[o];
          for (let i = 0; i < layer.inDim; i++) {
            dPrev[i] += layer.w[rowOffset + i] * dzo;
          }
        }
        delta = dPrev;
      }
    }
  }

  /** Apply Adam update on accumulated gradients (divided by batchSize) with global L2 clipping */
  stepAdam(lr: number, batchSize = 1, clipNorm = 5.0, beta1 = 0.9, beta2 = 0.999): void {
    this.adamStep += 1;
    const invBatch = 1 / Math.max(1, batchSize);
    const eps = 1e-8;
    const bc1 = 1 - Math.pow(beta1, this.adamStep);
    const bc2 = 1 - Math.pow(beta2, this.adamStep);

    // Compute global gradient L2 norm
    let normSq = 0;
    for (const layer of this.layers) {
      for (let i = 0; i < layer.gw.length; i++) {
        const g = layer.gw[i] * invBatch;
        normSq += g * g;
      }
      for (let i = 0; i < layer.gb.length; i++) {
        const g = layer.gb[i] * invBatch;
        normSq += g * g;
      }
    }
    const norm = Math.sqrt(normSq);
    const clipScale = norm > clipNorm ? clipNorm / norm : 1.0;

    for (const layer of this.layers) {
      for (let i = 0; i < layer.w.length; i++) {
        const g = layer.gw[i] * invBatch * clipScale;
        layer.mw[i] = beta1 * layer.mw[i] + (1 - beta1) * g;
        layer.vw[i] = beta2 * layer.vw[i] + (1 - beta2) * g * g;
        const mHat = layer.mw[i] / bc1;
        const vHat = layer.vw[i] / bc2;
        layer.w[i] -= (lr * mHat) / (Math.sqrt(vHat) + eps);
      }
      for (let i = 0; i < layer.b.length; i++) {
        const g = layer.gb[i] * invBatch * clipScale;
        layer.mb[i] = beta1 * layer.mb[i] + (1 - beta1) * g;
        layer.vb[i] = beta2 * layer.vb[i] + (1 - beta2) * g * g;
        const mHat = layer.mb[i] / bc1;
        const vHat = layer.vb[i] / bc2;
        layer.b[i] -= (lr * mHat) / (Math.sqrt(vHat) + eps);
      }
    }
    this.zeroGrad();
  }

  /** Hard copy parameters from another MLP with identical shape */
  copyFrom(other: MLP): void {
    for (let l = 0; l < this.layers.length; l++) {
      this.layers[l].w.set(other.layers[l].w);
      this.layers[l].b.set(other.layers[l].b);
    }
  }

  /** Polyak soft update: this = tau * other + (1 - tau) * this */
  softUpdateFrom(other: MLP, tau: number): void {
    const inv = 1 - tau;
    for (let l = 0; l < this.layers.length; l++) {
      const dstW = this.layers[l].w;
      const srcW = other.layers[l].w;
      for (let i = 0; i < dstW.length; i++) {
        dstW[i] = inv * dstW[i] + tau * srcW[i];
      }
      const dstB = this.layers[l].b;
      const srcB = other.layers[l].b;
      for (let i = 0; i < dstB.length; i++) {
        dstB[i] = inv * dstB[i] + tau * srcB[i];
      }
    }
  }

  /** Produce clean immutable snapshot for Glass-Box Neural Brain rendering */
  snapshot(trace: ForwardTrace): NetworkSnapshot {
    const layerSizes = [this.layers[0].inDim, ...this.layers.map((l) => l.outDim)];
    const weights: number[][][] = this.layers.map((layer) => {
      const mat: number[][] = [];
      for (let o = 0; o < layer.outDim; o++) {
        const row: number[] = [];
        const offset = o * layer.inDim;
        for (let i = 0; i < layer.inDim; i++) {
          row.push(layer.w[offset + i]);
        }
        mat.push(row);
      }
      return mat;
    });
    return {
      layerSizes,
      activations: trace.activations.map((a) => [...a]),
      weights,
    };
  }
}
