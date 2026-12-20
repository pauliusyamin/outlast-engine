# The Outlast Project

**Can a service pay for itself in an ordinary quarter and still keep food moving in a crisis?**

[Try the simulator](https://theoutlast.org/simulator) · [Explore the assumptions](https://theoutlast.org/engine) · [See the jury workflow](https://theoutlast.org/jury)

This is the standalone TypeScript engine behind The Outlast Project, a working prototype by Paulius Yamin. Students and food businesses can design a venture, price its services, test it under stress and revise it before pitching to a jury.

## Run a comparison

With Node.js 24 installed, download or clone this repository and run these commands from its root. No package installation, network access or API keys are needed to run the engine.

```sh
node example.ts
node --test --test-isolation=none engine.test.ts audit.test.ts
```

[The example](example.ts) compares two designs for a service supporting a dairy cooperative and a bakery. Both offer shared relief staff and cross-training. One buys a diesel generator. The other invests in solar-backed cold storage. The decisions and random seed stay fixed.

In the war scenario, the engine flags the generator's dependence on fuel. Solar avoids that dependency but leaves the venture with less cash after setup. In this example both designs end up borrowing. Try changing the price or capacity and see whether the trade-off survives.

## How it works

1. **Design.** Choose among six fictional organisations and 17 service components. Set the fee, target customers and capacity.
2. **Run an ordinary quarter.** The model estimates adoption from problem fit, price and customer budgets. It tracks setup costs, income, cash and debt.
3. **Apply four shocks.** A pandemic, regional war, economic slowdown and AI-related workforce disruption affect different resources. The engine reduces the protection a backup offers when it depends on something the crisis disrupts.
4. **Compare and revise.** Inspect missed orders, performance against simulated current practice, worker protection and finances. The same engine version, design history, decisions and seed reproduce the same results.

## Inspect the code

| File | What to look for |
| --- | --- |
| [model.ts](model.ts) | Company profiles, costs, dependencies, crisis assumptions and evidence needed for calibration |
| [engine.ts](engine.ts) | Adoption, shared points of failure, capacity, financial settlement and scoring |
| [proposals.ts](proposals.ts) | Proposal exchange and jury scoring, extracted from the browser application |
| [validation.ts](validation.ts) | Design amounts, allowed selections and company problem ownership |
| [audit.test.ts](audit.test.ts) | All 162 example decision paths, accounting, capacity and jury regression checks |
| [engine.test.ts](engine.test.ts) | Twelve tests covering reproducibility, pricing, shortages, false backups, proposal exchange and scoring |

## What the results mean

Version 0.2.0 uses illustrative parameters. The results describe scenarios, not forecasts or observed outcomes. The next research step is to compare assumptions with operator accounts and historical disruptions, publish uncertainty ranges and test predictions against independent cases. The AI scenario is exploratory.

This repository contains the engine and a command-line example. The web interface is available through the links above. The browser prototype stores work locally. Only share exported proposals that you have permission to disclose.

## Moving to engine 0.2.0

The standalone engine changes the exported proposal format and the scorecard API. Keep old proposal files with [engine 0.1.0](https://github.com/pauliusyamin/outlast-engine/tree/943ba963d5725cbc69e2d1afce5ed88a882e3df8). To compare old designs under the new rules, run their designs and decisions again and label them as new runs. Changing the version string alone will fail replay.

- Use `runBaseline` and append the result of each `playCrisis` in order. Use `runCrisis` for isolated experiments. Append new designs before playing a revised stage. Design and revision versions are zero-based indices into `team.designs`.
- `parseProposal` returns a team or an error string. It checks the engine version and rebuilds each result from the design history, decisions and seed. Consistent results cannot establish who authored a file. Preserve the original file when an import fails.
- `scorecard` returns null for incomplete runs or any stage without demand. A stage with no clients has null fill and access rates. Show these as unavailable. Invalid histories throw. Resolve replacement ballots before calling `juryAverage`, which accepts one complete 1–5 ballot per juror ID and team.
- `clientBaseRatio` replaces `clientsKept`. It includes growth and can exceed one. `revisionGain` replaces `learning`. It averages changes in fill rate on revised stages relative to the preceding design with the same starting client count, decision and shocks. With no design revision it is null. Jurors still assess the team's reasoning.

### Financial and operational assumptions

All amounts are illustrative euros. The price match charges 60% of the usual fee. The war surcharge adds €600 per average client once per quarter. The prompt-payment option models a 10% effective discount and halves the fraction paid late. Extra service earns half price only on delivered volume above ordinary demand. Decisions change continuity within available capacity.

Unpaid invoices become receivables and are collected in full the following quarter. For standalone calls, pass the previous result's receivables into the next carry. Costs exclude overdue invoices. Opening cash already reflects new setup spending. Closing cash equals opening cash plus collections, decision cash and loan principal, less costs. Debt increases by principal and borrowing cost. No automatic loan repayments are assumed.

Current practice uses the same shock draw without venture protections. It is a generic benchmark across portfolios. Partnership client counts already include public buyers, who share the same capacity. The model applies an access adjustment without simulating individual queues.

### Development checks

Node 24 runs the examples and tests without dependencies. For strict static checks, install the locked development dependencies with `npm ci --ignore-scripts`, then run `npm run typecheck` and `npm test`. The GitHub Actions workflow also runs the example.

## Facilitated workshop

[Run the 90-minute pilot](pilot/README.md) with one to six teams, a shared screen, downloadable recovery files and a printable action plan. Build the standalone browser file with `npm ci --ignore-scripts` and `npm run build`. The output is `dist/Outlast.html`.
