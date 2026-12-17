# The Outlast Project

**Can a service pay for itself in an ordinary quarter and still keep food moving in a crisis?**

[Try the simulator](https://theoutlast.org/simulator) · [Explore the assumptions](https://theoutlast.org/engine) · [See the jury workflow](https://theoutlast.org/jury)

This is the standalone TypeScript engine behind The Outlast Project, a working prototype by Paulius Yamin. Students and food businesses can design a venture, price its services, test it under stress and revise it before pitching to a jury.

## Run a comparison

With Node.js 24 installed, download or clone this repository and run these commands from its root. No package installation, network access or API keys are needed to run the engine.

```sh
node example.ts
node --test engine.test.ts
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
| [engine.test.ts](engine.test.ts) | Twelve tests covering reproducibility, pricing, shortages, false backups, proposal exchange and scoring |

## What the results mean

Version 0.1.0 uses illustrative parameters. The results describe scenarios, not forecasts or observed outcomes. The next research step is to compare assumptions with operator accounts and historical disruptions, publish uncertainty ranges and test predictions against independent cases. The AI scenario is exploratory.

This repository contains the engine and a command-line example. The web interface is available through the links above. The browser prototype stores work locally. Only share exported proposals that you have permission to disclose.
