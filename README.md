# RLAI Playground

Watch classic reinforcement learning agents learn in gridworlds, tune them, and compare two side by side. Everything runs in the browser: there is no server, account or API key.

- **Agents:** Q-learning, SARSA, Expected SARSA and first-visit Monte Carlo control
- **Maps:** Cliff Walking, a basic gridworld, Windy Gridworld, or your own from the map editor
- **Views:** state values, best actions, the learned route, action values for any cell, and learning curves
- **Sharing:** the page address always holds the full setup. The same setup and seed give the same run

## Develop

Needs Node 22.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Type check and build into `dist/` |
| `npm run preview` | Serve the build with the headers from `vercel.json` |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |
| `npm run test:e2e` | Browser tests against the production build |

Browser tests need Chromium once: `npx playwright install chromium`. To use an installed browser instead, set `PLAYWRIGHT_CHANNEL` to `chrome` or `msedge`.

## Deploy to Vercel

1. In Vercel, choose **Add New > Project** and import this repository.
2. Keep the detected settings and select **Deploy**. `vercel.json` already sets the build, the output folder and the security headers, and there are no environment variables.

After that, pushes to `main` go live and pull requests get preview links.

The content security policy only allows files from the site itself. If you add analytics, remote fonts or another outside service, add its address to the policy in `vercel.json`. The Vercel comment toolbar on preview links is blocked for the same reason.

## How it fits together

| Path | Role |
| --- | --- |
| `src/rl/` | Environments, agents and the runner. Plain TypeScript with no browser code |
| `src/worker/` | Trains in a web worker, and sends a new snapshot only once the page has drawn the last one |
| `src/config/` | The validated setup, share links, local saves and map edits |
| `src/state/` | The page's store and actions, and the connection to the worker |
| `src/components/` | The interface |

To add an agent, extend `TabularAgent` in `src/rl/agents/`, add its name to `AGENT_KINDS` in `src/rl/types.ts`, and follow the type errors: they point to the two places that need an entry.

Behaviour that may differ from a textbook:

- Monte Carlo uses a constant learning rate instead of averaging all returns, so the learning rate slider works for every agent.
- An episode stops at the step limit. The other agents treat that as a pause rather than a real ending, while Monte Carlo learns from the return so far.
- Wind pushes the agent after its move, and only the cell where it lands counts.
