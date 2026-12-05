import { SeededRNG, clamp } from './math';

export interface CartPoleState {
  x: number; // cart position [-2.4, 2.4]
  xDot: number; // cart velocity
  theta: number; // pole angle in radians [-0.2094, 0.2094]
  thetaDot: number; // pole angular velocity
}

export type CartPoleAction = 0 | 1; // 0 = Push Left, 1 = Push Right

export const CARTPOLE_CONSTANTS = {
  gravity: 9.8,
  massCart: 1.0,
  massPole: 0.1,
  length: 0.5, // half-pole length
  forceMag: 10.0,
  tau: 0.02, // 50 Hz physics step
  xThreshold: 2.4,
  thetaThresholdRad: (12 * Math.PI) / 180, // ~0.2094 rad
  maxSteps: 500,
};

/**
 * Faithful OpenAI Gym / Gymnasium CartPole-v1 2D physics simulation
 * with interactive external impulse ("Poke Pole!") support.
 */
export class CartPoleEnv {
  state: CartPoleState;
  steps = 0;
  lastAction: CartPoleAction = 1;
  /** Visual decay timer for user-applied poke/wind gust */
  lastImpulse = 0;

  constructor(rng: SeededRNG) {
    this.state = this.sampleInitialState(rng);
  }

  private sampleInitialState(rng: SeededRNG): CartPoleState {
    const randSmall = () => (rng.next() - 0.5) * 0.1;
    return {
      x: randSmall(),
      xDot: randSmall(),
      theta: randSmall(),
      thetaDot: randSmall(),
    };
  }

  reset(rng: SeededRNG): CartPoleState {
    this.state = this.sampleInitialState(rng);
    this.steps = 0;
    this.lastImpulse = 0;
    return { ...this.state };
  }

  /** Normalized state vector in roughly [-1, 1] for fast neural network convergence */
  getNormalizedState(): number[] {
    const { x, xDot, theta, thetaDot } = this.state;
    return [
      clamp(x / CARTPOLE_CONSTANTS.xThreshold, -2, 2),
      clamp(xDot / 3.0, -2, 2),
      clamp(theta / CARTPOLE_CONSTANTS.thetaThresholdRad, -2, 2),
      clamp(thetaDot / 3.0, -2, 2),
    ];
  }

  /** Interactive disturbance so the user can test a trained agent's reflexes! */
  applyImpulse(direction: -1 | 1, strength = 0.85): void {
    this.state.thetaDot += direction * strength;
    this.state.xDot += direction * strength * 0.25;
    this.lastImpulse = direction;
  }

  step(action: CartPoleAction): {
    state: CartPoleState;
    reward: number;
    terminated: boolean;
    truncated: boolean;
    done: boolean;
  } {
    const { gravity, massCart, massPole, length, forceMag, tau, xThreshold, thetaThresholdRad, maxSteps } =
      CARTPOLE_CONSTANTS;
    const totalMass = massCart + massPole;
    const poleMassLength = massPole * length;

    let { x, xDot, theta, thetaDot } = this.state;
    const force = action === 1 ? forceMag : -forceMag;
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);

    const temp = (force + poleMassLength * thetaDot * thetaDot * sinTheta) / totalMass;
    const thetaAcc =
      (gravity * sinTheta - cosTheta * temp) /
      (length * (4 / 3 - (massPole * cosTheta * cosTheta) / totalMass));
    const xAcc = temp - (poleMassLength * thetaAcc * cosTheta) / totalMass;

    // Semi-implicit / Euler step matching Gymnasium CartPole-v1
    x = x + tau * xDot;
    xDot = xDot + tau * xAcc;
    theta = theta + tau * thetaDot;
    thetaDot = thetaDot + tau * thetaAcc;

    this.state = { x, xDot, theta, thetaDot };
    this.steps += 1;
    this.lastAction = action;
    this.lastImpulse *= 0.82;
    if (Math.abs(this.lastImpulse) < 0.04) this.lastImpulse = 0;

    const terminated =
      x < -xThreshold ||
      x > xThreshold ||
      theta < -thetaThresholdRad ||
      theta > thetaThresholdRad;
    const truncated = !terminated && this.steps >= maxSteps;
    const done = terminated || truncated;

    // Classic +1 survival reward (0 on failure step)
    const reward = terminated ? 0 : 1;

    return {
      state: { ...this.state },
      reward,
      terminated,
      truncated,
      done,
    };
  }
}
