# WatchRL

[![在线体验](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-%E7%AB%8B%E5%8D%B3%E6%89%93%E5%BC%80-0F766E?style=for-the-badge)](https://b1ack5tar.github.io/WatchRL/)
[![English](https://img.shields.io/badge/English-2563EB?style=for-the-badge)](./README.md)
[![简体中文](https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-1C1917?style=for-the-badge)](./README.zh-CN.md)

用「透视大脑」的方式看懂强化学习 —— 纯前端 60fps 实时交互式强化学习可视化实验台。

---

## 为什么做 WatchRL？

大多数强化学习教程只在训练结束后展示静态奖励曲线。**WatchRL** 让你在智能体**正在学习的过程中**直接透视它的大脑：

- **零后端、零配置** —— 纯 TypeScript 编写的强化学习引擎（精确 Beta-Bernoulli 后验采样、表格型 TD 控制、从零实现的 MLP + Adam 神经网络），在浏览器内 60fps 流畅运行。
- **大脑透视仪（Glass-Box Inspector）** —— 实时展示决策公式、彩色拆解 Bellman 更新方程、状态价值热力图、四向 Q 值切分、TD 误差涟漪，以及神经网络的实时激活值与突触权重。
- **所见即所得交互** —— 亲自点击老虎机与 AI 较量、在训练中途手绘墙壁/悬崖/泥潭/宝箱，还能对训练好的倒立摆神经网络**物理戳一下**考验它的救场反应。
- **应用内中英双语** —— 页面右上角支持中文与英文一键无刷新切换。

---

## 三大交互式实验

### 01 · 多臂老虎机实验室（探索 vs. 利用）

![多臂老虎机实验室 — Beta 后验曲线与遗憾值赛跑](./docs/screenshots/zh-bandit-arcade.png)

- **三算法同台赛跑**：使用同步随机序列公平对比 **ε-Greedy**、**UCB1（乐观置信界）** 与 **Thompson 采样（精确 Beta-Bernoulli 后验）**。
- **决策机制可视化**：实时观察每台机器的 **$\text{Beta}(\alpha, \beta)$** 信念曲线随样本收窄、**UCB1** 琥珀色不确定性奖励柱条随拉动缩短，以及累计遗憾值（Regret）曲线的分化。
- **互动实验**：支持开启「透视真实概率」「动态漂移世界」、直接点击机器亲自拉杆，并内置 3 个一键引导实验。

### 02 · 魔法网格与悬崖漫步（价值传播与 TD 控制）

![魔法网格与悬崖漫步 — Q-Learning vs SARSA 同屏对决与实时 Bellman 拆解](./docs/screenshots/zh-gridworld-duel.png)

- **Q-Learning vs. SARSA 同屏对决**：在同一张可实时编辑的地图上并排训练离策略（Q-Learning）与同策略（SARSA）智能体。
- **复现经典 RL 现象**：直观重现 Sutton & Barto **悬崖漫步**分歧（Q-Learning 大胆贴悬崖抄近路，SARSA 稳健绕行上方安全大道），以及**折扣因子 $\gamma$** 短视 vs. 远见实验。
- **大脑透视图层**：自由开关**状态价值热力图 $V(s)$**、**四向 Q 值切分**、**最优策略箭头**、**TD 误差涟漪**与**贪心最优路径**。
- **实时 Bellman 拆解**：将每一步真实 $(s, a, r, s')$ 数值动态代入公式：
  - Q-Learning：$Q(s,a) \leftarrow Q(s,a) + \alpha \big[ r + \gamma \max_{a'} Q(s',a') - Q(s,a) \big]$
  - SARSA：$Q(s,a) \leftarrow Q(s,a) + \alpha \big[ r + \gamma Q(s',a') - Q(s,a) \big]$

### 03 · 倒立摆神经网络进化（深度强化学习）

![倒立摆神经网络进化 — 实时神经网络透视与平衡步数曲线](./docs/screenshots/zh-cartpole-brain.png)

- 忠实还原 50Hz **CartPole-v1** 二维物理动力学，由浏览器内实时训练的纯 TypeScript 神经网络直接操控。
- 支持一键切换 **策略梯度（REINFORCE + 价值基线 + 熵正则）** 与 **Double DQN（环形经验回放池 + Polyak 软目标网络 + Huber 损失）**。
- **实时神经网络透视**：亲眼看 4 维物理状态传感器信号穿过 `tanh` 隐层神经元与正/负突触权重，输出左右推力的动作概率或 Q 值。
- **物理戳杆互动**：快进完成训练（或倍速围观从零进化），冻结权重后点击 **向左/向右戳一下**，看神经网络如何瞬间反向冲刺救回倒立摆。

---

## 本地运行

```bash
npm install
npm run dev
```

### 运行强化学习引擎单元测试

```bash
npm test
```

测试套件完整校验了 Beta 概率密度归一化、多臂老虎机遗憾值收敛、悬崖漫步 Q-Learning vs. SARSA 策略分歧、折扣因子 $\gamma$ 策略翻转，以及 REINFORCE + Baseline 与 Double DQN 在 CartPole 上的稳定收敛。

### 生产构建与 GitHub Pages 自动部署

```bash
npm run build
```

仓库已内置自动部署工作流 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)。在仓库 **Settings → Pages → Source** 选择 **GitHub Actions** 后，每次推送到 `main` 分支都会自动完成测试、构建并部署至 `https://b1ack5tar.github.io/WatchRL/`。

---

## 项目结构

```text
src/
├── rl/                  # 纯 TypeScript 强化学习引擎（无 UI 依赖，Vitest 全覆盖测试）
│   ├── math.ts          # 可复现随机数、Box-Muller 高斯、Beta/Gamma 采样与 Beta 密度函数
│   ├── bandit.ts        # 多臂老虎机环境 + ε-Greedy / UCB1 / Thompson 采样与同台赛跑
│   ├── gridworld.ts     # 可编辑网格环境预设 + Q-Learning / SARSA 与完整转移轨迹
│   ├── neural.ts        # 零依赖多层感知机（Adam 优化器、梯度裁剪、权重与激活快照）
│   ├── cartpole.ts      # CartPole-v1 二维物理引擎与外部戳杆扰动
│   └── cartpoleAgents.ts# REINFORCE + 价值基线 与 Double DQN + 经验回放池
├── labs/                # 三大实验的 Canvas / SVG 交互式可视化界面
├── components/          # 顶部导航、RL 闭环导览、支持悬停读数的示波器折线图、进度轨道滑块
├── i18n/                # 中英双语文案与上下文
└── styles/              # 矿石白工业台面 + 深色光学视口 Design Tokens 与纯 CSS 样式
```
