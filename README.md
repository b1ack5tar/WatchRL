# WatchRL

[![Live Demo](https://img.shields.io/badge/Live_Demo-Launch-0F766E?style=for-the-badge)](https://b1ack5tar.github.io/WatchRL/)
[![English](https://img.shields.io/badge/English-1C1917?style=for-the-badge)](./README.md)
[![简体中文](https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-2563EB?style=for-the-badge)](./README.zh-CN.md)

Watch reinforcement learning come alive — an interactive, Glass-Box RL visualization studio running 100% in the browser.

---

## Why WatchRL?

Most RL tutorials show static reward plots after training finishes. **WatchRL** lets you step inside the agent's brain *while* it learns:

- **Zero backend, zero setup** — Pure TypeScript RL engine (exact Beta-Bernoulli sampling, Tabular TD Control, and a from-scratch MLP + Adam neural network) running smoothly at 60fps right in the browser.
- **Glass-Box Brain Inspector** — See live decision equations, color-coded Bellman updates, Q-value heatmaps, 4-direction Q-splits, TD-error ripples, and live neural activations & synapse weights.
- **Direct Manipulation** — Click slot machines to compete against AI, paint walls/cliffs/mud/treasures *mid-training*, and physically **poke** a neural-controlled CartPole to watch it recover.
- **Bilingual UI (EN / 中文)** — Switch instantaneously between English and Chinese inside the app.

---

## The Three Interactive Labs

### 01 · Multi-Armed Bandit Arcade (`Exploration vs. Exploitation`)

![Multi-Armed Bandit Arcade — Beta Posterior Curves & Regret Race](./docs/screenshots/bandit-arcade.png)

- Compare **ε-Greedy**, **UCB1 (Optimism in the Face of Uncertainty)**, and **Thompson Sampling (Exact Beta-Bernoulli Posterior)** side-by-side in a synchronized 3-way race using common random numbers.
- Watch exact **Beta($\alpha, \beta$)** belief curves sharpen in real time, **UCB1** uncertainty bars shrink with every pull, and cumulative regret curves separate.
- Toggle **X-Ray True Odds**, enable **Non-Stationary Drifting World**, or click machines yourself to beat the algorithms.

### 02 · GridWorld & CliffWalking Explorer (`Value-Based TD Control`)

![GridWorld & CliffWalking Explorer — Q-Learning vs SARSA Duel & Live Bellman Update](./docs/screenshots/gridworld-duel.png)

- Run **Q-Learning (Off-Policy)** vs. **SARSA (On-Policy)** side-by-side in **Dual-Arena Duel Mode** on the exact same live-editable map.
- Reproduce the classic Sutton & Barto **Cliff Walking** divergence (Q-Learning boldly hugs the cliff edge; SARSA climbs to the safe upper highway) and the **Discount Factor $\gamma$** delayed-gratification test.
- Toggle X-Ray layers: **State Value Heatmap $V(s)$**, **4-Way Directional Q-Split**, **Policy Arrows**, **TD-Error Ripples**, and **Learned Greedy Path Ribbon**.
- Live **Bellman Update Inspector** showing real numbers plugged into:
  - Q-Learning: $Q(s,a) \leftarrow Q(s,a) + \alpha \big[ r + \gamma \max_{a'} Q(s',a') - Q(s,a) \big]$
  - SARSA: $Q(s,a) \leftarrow Q(s,a) + \alpha \big[ r + \gamma Q(s',a') - Q(s,a) \big]$

### 03 · CartPole Balance Evolution (`Deep Neural RL`)

![CartPole Balance Evolution — Live Neural Brain X-Ray & Survival Curve](./docs/screenshots/cartpole-brain.png)

- Faithful 50Hz **CartPole-v1** 2D physics simulation controlled by real pure-TypeScript neural networks trained live in your browser.
- Switch between **Policy Gradient (REINFORCE with Learned Value Baseline & Entropy Bonus)** and **Double DQN (Circular Experience Replay + Polyak Soft Target Network + Huber Loss)**.
- **Live Neural Brain X-Ray**: Watch 4 state sensors flow through hidden `tanh` neurons and excitatory/inhibitory synapse weights to output Left/Right action probabilities or Q-values.
- **Interactive Poke Controls**: Fast-forward training (or watch it evolve live), freeze weights, and **Poke Left / Poke Right** to test the trained neural network's reflexes!

---

## Quick Start

```bash
npm install
npm run dev
```

### Run RL Engine Verification Tests

```bash
npm test
```

The test suite verifies exact Beta PDF normalization, Bandit regret convergence, Sutton & Barto CliffWalking Q-Learning vs. SARSA policy divergence, discount factor $\gamma$ policy switching, and reliable CartPole convergence for both REINFORCE + Baseline and Double DQN.

### Build & GitHub Pages Deployment

```bash
npm run build
```

An automated GitHub Actions workflow is included at [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). With **Settings → Pages → Source: GitHub Actions** enabled, every push to `main` automatically tests, builds, and deploys to `https://b1ack5tar.github.io/WatchRL/`.

---

## Architecture

```text
src/
├── rl/                  # Pure, UI-independent TypeScript RL engine (100% tested via Vitest)
│   ├── math.ts          # Seeded PRNG, Box-Muller Gaussian, Marsaglia-Tsang Beta/Gamma, Beta PDF
│   ├── bandit.ts        # Multi-Armed Bandit env + ε-Greedy, UCB1, Thompson Sampling + Race runner
│   ├── gridworld.ts     # Editable GridWorld presets + Q-Learning & SARSA + transition traces
│   ├── neural.ts        # Zero-dependency MLP with Adam optimizer, gradient clipping & snapshots
│   ├── cartpole.ts      # CartPole-v1 2D physics with external poke impulse
│   └── cartpoleAgents.ts# REINFORCE + Value Baseline & Double DQN with Experience Replay
├── labs/                # Interactive Canvas/SVG visualizations for all 3 labs
├── components/          # Header, RL Loop Banner, interactive hover-crosshair oscilloscope LineChart, filled ParamSlider
├── i18n/                # Instant bilingual English / Chinese copy
└── styles/              # Architectural daylight deck + deep optical viewport design tokens & Vanilla CSS
```
