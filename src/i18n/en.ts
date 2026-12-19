export interface Translations {
  app: {
    title: string;
    subtitle: string;
    loopToggle: string;
    github: string;
    labs: {
      bandit: { num: string; title: string; short: string; concept: string };
      gridworld: { num: string; title: string; short: string; concept: string };
      cartpole: { num: string; title: string; short: string; concept: string };
    };
  };
  loop: {
    heading: string;
    description: string;
    state: string;
    stateSub: string;
    brain: string;
    brainSub: string;
    action: string;
    actionSub: string;
    env: string;
    envSub: string;
    reward: string;
    rewardSub: string;
    exploreTag: string;
    exploitTag: string;
  };
  controls: {
    play: string;
    pause: string;
    step: string;
    reset: string;
    speed: string;
    fastForward: string;
    episodes: string;
    steps: string;
  };
  bandit: {
    eyebrow: string;
    title: string;
    lead: string;
    modeFocus: string;
    modeRace: string;
    algoLabels: {
      'epsilon-greedy': string;
      ucb1: string;
      thompson: string;
    };
    algoTaglines: {
      'epsilon-greedy': string;
      ucb1: string;
      thompson: string;
    };
    peekTruth: string;
    hideTruth: string;
    shuffleArms: string;
    driftToggle: string;
    clickToPullHint: string;
    trueProb: string;
    estMean: string;
    ucbBonus: string;
    sampledTheta: string;
    pulls: string;
    optimalBadge: string;
    humanTitle: string;
    humanSubtitle: string;
    humanRegret: string;
    humanHits: string;
    chartRegret: string;
    chartOptimal: string;
    brainHeading: string;
    decisionExplored: string;
    decisionExploited: string;
    decisionIdle: string;
    formulaHeading: string;
    paramsHeading: string;
    epsilonLabel: string;
    epsilonHint: string;
    ucbCLabel: string;
    ucbCHint: string;
    stepSizeLabel: string;
    stepSizeHint: string;
    stepSizeAvg: string;
    experimentsHeading: string;
    experiments: {
      greedyTrap: { label: string; insight: string };
      thompsonMagic: { label: string; insight: string };
      driftChaos: { label: string; insight: string };
    };
  };
  gridworld: {
    eyebrow: string;
    title: string;
    lead: string;
    modeSingle: string;
    modeDuel: string;
    algoQ: string;
    algoSarsa: string;
    algoQDesc: string;
    algoSarsaDesc: string;
    presets: {
      cliff: string;
      maze: string;
      discount: string;
      bridge: string;
    };
    brushesHeading: string;
    brushes: {
      wall: string;
      cliff: string;
      mud: string;
      goal: string;
      gem: string;
      empty: string;
      start: string;
    };
    layersHeading: string;
    layerHeatmap: string;
    layerQTriangles: string;
    layerArrows: string;
    layerRipples: string;
    layerGreedyPath: string;
    paintHint: string;
    hoverPrompt: string;
    cellInspector: string;
    bellmanHeading: string;
    bellmanIdle: string;
    tdErrorLabel: string;
    tdTargetLabel: string;
    oldQLabel: string;
    newQLabel: string;
    slippedBadge: string;
    exploreBadge: string;
    exploitBadge: string;
    chartReturn: string;
    chartMovingAvg: string;
    paramsHeading: string;
    alphaLabel: string;
    alphaHint: string;
    gammaLabel: string;
    gammaHint: string;
    epsilonLabel: string;
    epsilonHint: string;
    slipLabel: string;
    slipHint: string;
    duelNotice: string;
    statsEpisode: string;
    statsSteps: string;
    statsLastReturn: string;
    experimentsHeading: string;
    experiments: {
      cliffDuel: { label: string; insight: string };
      shortSighted: { label: string; insight: string };
      farSighted: { label: string; insight: string };
      windyBridge: { label: string; insight: string };
    };
  };
  cartpole: {
    eyebrow: string;
    title: string;
    lead: string;
    algoPG: string;
    algoDQN: string;
    algoPGDesc: string;
    algoDQNDesc: string;
    pokeLeft: string;
    pokeRight: string;
    pokeHint: string;
    turboBtn: string;
    evalMode: string;
    trainMode: string;
    angleLabel: string;
    posLabel: string;
    currentSteps: string;
    bestSteps: string;
    avg20Steps: string;
    masteredBadge: string;
    brainHeading: string;
    brainSubPG: string;
    brainSubDQN: string;
    inputNames: [string, string, string, string];
    actionLeft: string;
    actionRight: string;
    stateValueLabel: string;
    entropyLabel: string;
    replayLabel: string;
    lossLabel: string;
    chartSurvival: string;
    chartAvg20: string;
    milestoneLabel: string;
    synapseLegend: string;
    paramsHeading: string;
    lrLabel: string;
    lrHint: string;
    gammaLabel: string;
    gammaHint: string;
    explorePGLabel: string;
    explorePGHint: string;
    exploreDQNLabel: string;
    exploreDQNHint: string;
    autoDecayLabel: string;
    experimentsHeading: string;
    experiments: {
      watchEvolution: { label: string; insight: string };
      instantMastery: { label: string; insight: string };
      compareDQN: { label: string; insight: string };
    };
  };
}

export const en: Translations = {
  app: {
    title: 'WatchRL',
    subtitle: 'Glass-Box Reinforcement Learning Studio',
    loopToggle: 'How RL Works',
    github: 'GitHub',
    labs: {
      bandit: {
        num: '01',
        title: 'Bandit Arcade',
        short: 'Bandits',
        concept: 'Explore vs. Exploit',
      },
      gridworld: {
        num: '02',
        title: 'GridWorld Explorer',
        short: 'GridWorld',
        concept: 'Values & Bellman',
      },
      cartpole: {
        num: '03',
        title: 'CartPole Evolution',
        short: 'CartPole',
        concept: 'Deep Neural RL',
      },
    },
  },
  loop: {
    heading: 'The Core Reinforcement Learning Loop',
    description:
      'Every RL algorithm — from a 5-arm slot machine to a neural pole balancer — repeats the same four-beat cycle: observe state, choose action, receive reward, update beliefs.',
    state: 'State sₜ',
    stateSub: 'What the agent sees right now',
    brain: 'Policy / Brain',
    brainSub: 'Q-table, posterior, or neural net',
    action: 'Action aₜ',
    actionSub: 'Explore randomly or exploit best',
    env: 'Environment',
    envSub: 'Physics, maze, or hidden odds',
    reward: 'Reward rₜ',
    rewardSub: 'Scalar feedback driving learning',
    exploreTag: 'Amber = Exploration (trying uncertain choices)',
    exploitTag: 'Teal = Exploitation (picking highest known value)',
  },
  controls: {
    play: 'Run',
    pause: 'Pause',
    step: 'Step +1',
    reset: 'Reset',
    speed: 'Speed',
    fastForward: 'Skip',
    episodes: 'eps',
    steps: 'steps',
  },
  bandit: {
    eyebrow: 'Lab 01 · Exploration vs. Exploitation',
    title: 'Multi-Armed Bandit Arcade',
    lead: 'Five machines hide different payout odds. Watch how ε-Greedy, UCB1, and Thompson Sampling balance trying uncertain arms against harvesting the best one.',
    modeFocus: 'Glass-Box Focus',
    modeRace: '3-Way Algorithm Race',
    algoLabels: {
      'epsilon-greedy': 'ε-Greedy',
      ucb1: 'UCB1 (Optimism)',
      thompson: 'Thompson Sampling',
    },
    algoTaglines: {
      'epsilon-greedy': 'Flips a biased coin (ε) to pick randomly; otherwise grabs the current leader.',
      ucb1: 'Adds an uncertainty bonus to rarely pulled arms — optimistic in the face of doubt.',
      thompson: 'Maintains a Beta belief curve per arm, draws one sample from each, and pulls the highest.',
    },
    peekTruth: 'X-Ray True Odds',
    hideTruth: 'Hide True Odds',
    shuffleArms: 'Shuffle Odds',
    driftToggle: 'Drifting World',
    clickToPullHint: 'Click any machine to pull it yourself — compete against the algorithms!',
    trueProb: 'True p',
    estMean: 'Est. Q(a)',
    ucbBonus: '+ Bonus',
    sampledTheta: 'Sample θ',
    pulls: 'pulls',
    optimalBadge: 'BEST',
    humanTitle: 'Your Manual Score',
    humanSubtitle: 'Click machines directly to test your own intuition',
    humanRegret: 'Regret',
    humanHits: 'Hits',
    chartRegret: 'Cumulative Regret (lower is smarter)',
    chartOptimal: '% Optimal Arm Chosen',
    brainHeading: 'Glass-Box Decision Inspector',
    decisionExplored: 'EXPLORED uncertain arm',
    decisionExploited: 'EXPLOITED current best',
    decisionIdle: 'Press Run, Step +1, or click any machine to start.',
    formulaHeading: 'Live Decision Rule',
    paramsHeading: 'Algorithm Knobs',
    epsilonLabel: 'Exploration ε',
    epsilonHint: 'Probability that ε-Greedy ignores its estimate and pulls a random arm.',
    ucbCLabel: 'UCB Confidence c',
    ucbCHint: 'Higher c widens the amber uncertainty bar, pushing UCB1 to investigate unpulled arms.',
    stepSizeLabel: 'Step Size α',
    stepSizeHint: '0 = exact sample average. Raise α (e.g. 0.2) to track drifting rewards faster.',
    stepSizeAvg: '1/N (avg)',
    experimentsHeading: 'Guided Experiments',
    experiments: {
      greedyTrap: {
        label: 'Why Pure Greedy (ε=0) Gets Trapped',
        insight:
          'With ε=0, ε-Greedy stops exploring after the first lucky hit — watch its regret climb linearly while UCB1 & Thompson curve flat!',
      },
      thompsonMagic: {
        label: 'Watch Beta Curves Narrow (Thompson)',
        insight:
          'Each arm starts as a flat uniform belief. Every win/loss sharpens its Beta curve until sampled dots reliably pick the best arm.',
      },
      driftChaos: {
        label: 'Non-Stationary Drifting World',
        insight:
          'True payout odds drift continuously! Constant step-size α=0.25 forgets stale history faster than 1/N sample averages.',
      },
    },
  },
  gridworld: {
    eyebrow: 'Lab 02 · Temporal-Difference Control',
    title: 'GridWorld & CliffWalking Explorer',
    lead: 'Paint walls, cliffs, mud, and treasure live on the board. Watch Q-values ripple backwards from goals and see why Q-Learning and SARSA disagree near danger.',
    modeSingle: 'Single Explorer',
    modeDuel: 'Q-Learning vs. SARSA Duel',
    algoQ: 'Q-Learning (Off-Policy)',
    algoSarsa: 'SARSA (On-Policy)',
    algoQDesc: 'Assumes optimal future moves — boldly hugs the cliff edge.',
    algoSarsaDesc: 'Accounts for its own ε-exploration — takes a cautious upper detour.',
    presets: {
      cliff: 'Cliff Walking',
      maze: 'Treasure Maze',
      discount: 'Discount γ Test',
      bridge: 'Windy Bridge',
    },
    brushesHeading: 'Live Map Painter',
    brushes: {
      wall: 'Wall',
      cliff: 'Cliff -100',
      mud: 'Mud -4',
      goal: 'Treasure +30',
      gem: 'Gem +12',
      empty: 'Erase',
      start: 'Start',
    },
    layersHeading: 'X-Ray Visual Layers',
    layerHeatmap: 'Value Heatmap',
    layerQTriangles: '4-Way Q Split',
    layerArrows: 'Policy Arrows',
    layerRipples: 'TD-Error Ripples',
    layerGreedyPath: 'Greedy Path',
    paintHint: 'Click & drag any tile on the board to edit the world — even mid-training!',
    hoverPrompt: 'Hover any cell on the grid to inspect its 4 directional Q(s, a) values.',
    cellInspector: 'Cell Q-Values',
    bellmanHeading: 'Live Bellman Update',
    bellmanIdle: 'Step or run the agent to watch each (s, a, r, s′) Bellman update live.',
    tdErrorLabel: 'TD Error δ',
    tdTargetLabel: 'TD Target',
    oldQLabel: 'Old Q',
    newQLabel: 'New Q',
    slippedBadge: 'Wind Slip!',
    exploreBadge: 'Random ε-Explore',
    exploitBadge: 'Greedy Exploit',
    chartReturn: 'Episode Return (smoothed)',
    chartMovingAvg: '15-ep Moving Avg',
    paramsHeading: 'RL Hyperparameters',
    alphaLabel: 'Learning Rate α',
    alphaHint: 'How strongly each new experience overwrites the old Q-value estimate.',
    gammaLabel: 'Discount Factor γ',
    gammaHint: 'How much the agent cares about future rewards vs. immediate payoff.',
    epsilonLabel: 'Exploration ε',
    epsilonHint: 'Chance of taking a random action. Crucial for Q-Learning vs. SARSA contrast!',
    slipLabel: 'Wind Slip Chance',
    slipHint: 'Chance that wind blows the agent 90° sideways from its intended move.',
    duelNotice: 'Both agents share the exact same editable map and hyperparameters.',
    statsEpisode: 'Episode',
    statsSteps: 'Steps',
    statsLastReturn: 'Last Return',
    experimentsHeading: 'Guided Experiments',
    experiments: {
      cliffDuel: {
        label: 'Classic Cliff Duel: Bold vs. Safe',
        insight:
          'After ~250 episodes on Cliff Walking, Q-Learning traces the razor-thin cliff edge while SARSA climbs up to the safe top highway!',
      },
      shortSighted: {
        label: 'Short-Sighted Agent (γ = 0.30)',
        insight:
          'With γ = 0.30, future rewards shrink fast: the agent grabs the instant +12 Gem instead of crossing -4 Mud for +30 Treasure.',
      },
      farSighted: {
        label: 'Far-Sighted Agent (γ = 0.95)',
        insight:
          'With γ = 0.95, the agent endures -4 Mud today to claim the +30 Grand Treasure tomorrow (-4 + 0.95×30 = +24.5 > +12)!',
      },
      windyBridge: {
        label: 'Windy Bridge Risk',
        insight:
          '15% sideways wind makes the narrow cliff bridge deadly — watch how agents weigh the risky bridge against the muddy upper path.',
      },
    },
  },
  cartpole: {
    eyebrow: 'Lab 03 · Deep Neural Reinforcement Learning',
    title: 'CartPole Balance Evolution',
    lead: 'No lookup table can cover continuous physics. Watch a live neural network train from random flailing to rock-solid balance right in your browser — then poke the pole to test its reflexes.',
    algoPG: 'Policy Gradient (REINFORCE + Baseline)',
    algoDQN: 'Double DQN (Replay + Target Net)',
    algoPGDesc: 'Directly adjusts action probabilities π(a|s) using advantage returns Aₜ = Gₜ − V(sₜ).',
    algoDQNDesc: 'Predicts Q(s, Left) & Q(s, Right) from replayed transitions with a soft target network.',
    pokeLeft: 'Poke Left ⇠',
    pokeRight: 'Poke Right ⇢',
    pokeHint: 'Nudge the pole while running to watch the neural network catch itself!',
    turboBtn: '+30 Episodes',
    evalMode: 'Test Only (Frozen)',
    trainMode: 'Live Training',
    angleLabel: 'Angle θ',
    posLabel: 'Cart x',
    currentSteps: 'Current',
    bestSteps: 'Best',
    avg20Steps: 'Avg (20)',
    masteredBadge: 'Balanced!',
    brainHeading: 'Live Neural Brain X-Ray',
    brainSubPG: '4 state inputs → 12 tanh hidden neurons → Softmax π(Left | Right)',
    brainSubDQN: '4 state inputs → 16 tanh hidden neurons → Linear Q(s, Left | Right)',
    inputNames: ['Pos x', 'Vel ẋ', 'Angle θ', 'AngVel θ̇'],
    actionLeft: 'Push Left',
    actionRight: 'Push Right',
    stateValueLabel: 'Est. Value V(s)',
    entropyLabel: 'Policy Entropy',
    replayLabel: 'Replay Buffer',
    lossLabel: 'Update Loss',
    chartSurvival: 'Episode Survival Steps (max 500)',
    chartAvg20: '20-ep Moving Avg',
    milestoneLabel: '200-step milestone',
    synapseLegend: '+Excitatory / −Inhibitory',
    paramsHeading: 'Neural RL Knobs',
    lrLabel: 'Learning Rate',
    lrHint: 'Adam optimizer step size. Too high causes instability; too low learns slowly.',
    gammaLabel: 'Discount γ',
    gammaHint: 'Weights how far ahead each balancing move counts toward total survival.',
    explorePGLabel: 'Entropy Bonus β',
    explorePGHint: 'Encourages diverse actions early on so the policy doesn’t lock in prematurely.',
    exploreDQNLabel: 'Manual ε',
    exploreDQNHint: 'Used when Auto ε-Decay is unchecked.',
    autoDecayLabel: 'Auto ε-Decay (0.90 → 0.02)',
    experimentsHeading: 'Guided Experiments',
    experiments: {
      watchEvolution: {
        label: 'Watch Policy Gradient Learn Live',
        insight:
          'Start fresh at 4× speed — watch survival climb from ~20 random steps to 200–500 as synapse weights sharpen!',
      },
      instantMastery: {
        label: 'Fast-Forward +120 Episodes & Poke!',
        insight:
          'Trains 120 episodes immediately so you can poke the pole left/right and watch hidden neurons react in real time!',
      },
      compareDQN: {
        label: 'Switch to Double DQN + Replay',
        insight:
          'DQN learns off-policy from a circular Experience Replay buffer and outputs Q-values instead of probabilities.',
      },
    },
  },
};
