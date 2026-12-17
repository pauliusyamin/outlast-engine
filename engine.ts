/**
 * The Outlast Project simulation engine (v0). Pure, deterministic functions: the same
 * design, decisions and seed always give the same results, so a team or a
 * reviewer can reproduce any run.
 */
import {
  BASE_MONTHLY_COST,
  CAPACITY_UNIT_COST,
  COMPANY_BY_ID,
  CRISIS_BY_ID,
  currentDesign,
  lastResult,
  DEPENDENCY_LABEL,
  DIMENSIONS,
  LEVER_BY_ID,
  START_CAPITAL,
  type Crisis,
  type Dependency,
  type Design,
  type Dim,
  type Effect,
  type Lever,
  type StageResult,
  type Team,
} from "./model.ts";

/** Operational parts that decide whether orders go out. Demand and finance hit money, not output. */
const OPERATIONAL: Dim[] = ["workforce", "logistics", "energy", "digital", "inputs", "skills"];
const ORDERS_PER_CLIENT_MONTH = 20;
const MAX_PROTECTION = 0.85;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const round = (v: number) => Math.round(v);

/** Small, fast seeded PRNG (mulberry32) over a string hash. */
export function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const leversOf = (design: Design): Lever[] =>
  design.levers.flatMap((id) => LEVER_BY_ID[id] ?? []);

export const setupCost = (design: Design) => leversOf(design).reduce((s, l) => s + l.setupCost, 0);

export const monthlyRunningCost = (design: Design) =>
  BASE_MONTHLY_COST +
  design.capacity * CAPACITY_UNIT_COST +
  leversOf(design).reduce((s, l) => s + l.monthlyCost, 0);

/** How much of a lever's protection is lost when a crisis hits what it depends on. */
export function dependencyLoss(
  lever: Lever,
  crisis?: Crisis,
): { loss: number; dependency?: Dependency } {
  if (!crisis) return { loss: 0 };
  let worst: { loss: number; dependency?: Dependency } = { loss: 0 };
  for (const dep of lever.dependsOn) {
    const loss = crisis.failed[dep] ?? 0;
    if (loss > worst.loss) worst = { loss, dependency: dep };
  }
  return worst;
}

/** Share of the chosen companies' problems that at least one building block addresses. */
export function problemFit(design: Design): number {
  const problems = design.companyIds
    .flatMap((id) => COMPANY_BY_ID[id]?.problems ?? [])
    .filter((p) => design.problemIds.includes(p.id));
  if (problems.length === 0) return 0;
  const levers = leversOf(design);
  const solved = problems.filter((p) =>
    p.dims.some((d) => levers.some((l) => (l.protects[d] ?? 0) >= 0.1)),
  );
  return solved.length / problems.length;
}

/** Average monthly budget of the companies the team built its venture around. */
export function averageBudget(design: Design): number {
  const companies = design.companyIds.flatMap((id) => COMPANY_BY_ID[id] ?? []);
  if (companies.length === 0) return 800;
  return companies.reduce((s, c) => s + c.monthlyBudget, 0) / companies.length;
}

export function everydayValue(design: Design): number {
  return clamp(leversOf(design).reduce((s, l) => s + l.everydayValue, 0));
}

/** Share of target clients who sign up in an ordinary quarter. */
export function adoption(design: Design): number {
  // Demand falls as the price approaches, then passes, what the companies said they could pay.
  const ratio = Math.max(0, design.price) / averageBudget(design);
  const priceFit = clamp(1.25 - 0.6 * ratio ** 1.5);
  return clamp(priceFit * (0.55 + 0.45 * everydayValue(design)) * (0.7 + 0.3 * problemFit(design)));
}

export type Exposure = { exposures: Record<Dim, number>; commonMode: StageResult["commonMode"] };

export function exposures(
  design: Design | null,
  crisis: Crisis,
  jitter: () => number = () => 0.5,
): Exposure {
  const levers = design ? leversOf(design) : [];
  const commonMode: StageResult["commonMode"] = [];
  const losses = new Map<string, number>();
  for (const l of levers) {
    const { loss, dependency } = dependencyLoss(l, crisis);
    losses.set(l.id, loss);
    if (dependency && loss >= 0.2) commonMode.push({ leverId: l.id, dependency, loss });
  }
  const result = {} as Record<Dim, number>;
  for (const d of DIMENSIONS) {
    // ±10% seeded variation so no two runs of a crisis are identical across teams.
    const base = (crisis.shocks[d] ?? 0) * (0.9 + 0.2 * jitter());
    const added = levers.reduce((s, l) => s + (l.adds?.[d] ?? 0), 0);
    const shock = clamp(base * (1 + 2 * added) + added * (crisis.failed.cloud ?? 0));
    const protection = Math.min(
      MAX_PROTECTION,
      levers.reduce((s, l) => s + (l.protects[d] ?? 0) * (1 - (losses.get(l.id) ?? 0)), 0),
    );
    result[d] = clamp(shock * (1 - protection));
  }
  return { exposures: result, commonMode };
}

export function continuity(exp: Record<Dim, number>): number {
  return OPERATIONAL.reduce((c, d) => c * (1 - 0.55 * exp[d]), 1);
}

const PRIORITY_ACCESS: Record<Design["priority"], number> = {
  "essential-first": 0.12,
  proportional: 0.04,
  "members-first": -0.04,
  "first-come": -0.1,
};

export type Carry = { cash: number; debt: number; clients: number };

/** An ordinary quarter: does the venture pay its way before any crisis? */
export function runBaseline(design: Design, designVersion = 0): StageResult {
  const months = 3;
  const clients = round(design.targetClients * adoption(design));
  const coverage = clients === 0 ? 1 : clamp(design.capacity / clients);
  const revenue = round(clients * design.price * months * (0.7 + 0.3 * coverage));
  const publicIncome = publicSupport(design, undefined) * months;
  const costs = round(monthlyRunningCost(design) * months);
  const cashStart = START_CAPITAL - setupCost(design);
  const { cash, debt } = settle(cashStart + revenue + publicIncome - costs, 0, 0);
  const zero = Object.fromEntries(DIMENSIONS.map((d) => [d, 0])) as Record<Dim, number>;
  const notes: string[] = [];
  if (adoption(design) < 0.5)
    notes.push(
      "Fewer than half your target clients signed up. Check your price against what the companies said they could pay, and whether your service is useful in an ordinary week.",
    );
  if (problemFit(design) < 0.5)
    notes.push("Your building blocks address fewer than half of the problems you picked.");
  if (coverage < 1)
    notes.push("You signed more clients than your capacity can serve, even in an ordinary week.");
  if (revenue + publicIncome < costs)
    notes.push(
      "You lose money in an ordinary quarter. A service that only pays off in a crisis is hard to keep alive.",
    );
  return {
    stage: "baseline",
    designVersion,
    clientsStart: clients,
    clientsEnd: clients,
    revenue: revenue + round(publicIncome),
    costs,
    cashStart,
    cashEnd: cash,
    debt,
    fillRate: coverage,
    currentPracticeFillRate: 1,
    workerProtection: workerScore(design, zero, {}),
    foodAccess: clamp(coverage + PRIORITY_ACCESS[design.priority] / 2),
    unfilledOrders: round(clients * (1 - coverage) * months * ORDERS_PER_CLIENT_MONTH),
    exposures: zero,
    commonMode: [],
    notes,
  };
}

function workerScore(design: Design, exp: Record<Dim, number>, effect: Effect) {
  const levers = leversOf(design);
  return clamp(
    0.35 +
      0.6 * levers.reduce((s, l) => s + l.worker, 0) +
      (effect.worker ?? 0) -
      0.35 * exp.workforce -
      0.2 * exp.skills,
  );
}

/** Monthly public money: co-funding for partnerships and standby contracts, cut when public budgets fail. */
function publicSupport(design: Design, crisis: Crisis | undefined) {
  const budgetLoss = crisis?.failed["public-budget"] ?? 0;
  let income = 0;
  if (design.model === "partnership")
    income += 0.3 * leversOf(design).reduce((s, l) => s + l.monthlyCost, 0);
  if (design.levers.includes("public-standby")) income += 1500;
  return income * (1 - budgetLoss);
}

function settle(cash: number, debt: number, financeShock: number) {
  if (cash >= 0) return { cash: round(cash), debt: round(debt) };
  // An emergency loan covers the gap; borrowing in a crisis costs more.
  return { cash: 0, debt: round(debt + -cash * (1.1 + 0.2 * financeShock)) };
}

export function runCrisis(
  design: Design,
  crisis: Crisis,
  decisionId: string,
  carry: Carry,
  seed: string,
  newSetupCost = 0,
  designVersion = 0,
): StageResult {
  const option =
    crisis.decision.options.find((o) => o.id === decisionId) ?? crisis.decision.options[0];
  const effect: Effect = option?.effect ?? {};
  const jitter = rng(`${seed}:${crisis.id}`);
  const { exposures: exp, commonMode } = exposures(design, crisis, jitter);
  const months = crisis.months;

  const coverage =
    carry.clients === 0 ? 1 : clamp(design.capacity / (carry.clients * crisis.surge));
  const fillRate = clamp(continuity(exp) * coverage + (effect.continuity ?? 0));
  const practice = exposures(null, crisis, rng(`${seed}:${crisis.id}`));
  const currentPracticeFillRate = continuity(practice.exposures);

  const churn = clamp(0.35 * (1 - fillRate) + 0.15 * exp.demand - (effect.trust ?? 0), 0, 0.6);
  const clientsEnd = round(carry.clients * (1 - churn));
  const avgClients = (carry.clients + clientsEnd) / 2;
  // Subscriptions keep most revenue; unfilled orders are refunded in part.
  const revenueFactor = crisis.revenue * (1 - 0.5 * exp.demand) * (0.7 + 0.3 * fillRate);
  // Extra help delivered above the ordinary level is billed at half the monthly price.
  const surgeFees =
    Math.max(0, crisis.surge - 1) * Math.min(fillRate, coverage) * avgClients * design.price * 0.5;
  const revenue = round(
    (avgClients * design.price * revenueFactor + surgeFees + publicSupport(design, crisis)) *
      months,
  );
  const costs = round(
    (monthlyRunningCost(design) * crisis.costs + (effect.monthlyCost ?? 0)) * months,
  );
  const latePayments = round(revenue * 0.4 * exp.finance);

  const cashStart = carry.cash - newSetupCost;
  const { cash, debt } = settle(
    cashStart + revenue - costs - latePayments + (effect.cash ?? 0),
    carry.debt,
    crisis.shocks.finance ?? 0,
  );

  const notes: string[] = [];
  for (const c of commonMode) {
    notes.push(
      `${LEVER_BY_ID[c.leverId]?.name ?? c.leverId} relied on ${DEPENDENCY_LABEL[c.dependency]}, which this crisis also hit. It lost about ${Math.round(c.loss * 100)}% of its protection.`,
    );
  }
  if (coverage < 0.8)
    notes.push(
      `Clients needed ${Math.round(crisis.surge * 100)}% of their usual help at the same time. Your capacity covered only ${Math.round(coverage * 100)}% of it.`,
    );
  if (latePayments > 0)
    notes.push(
      `€${latePayments.toLocaleString("en")} of revenue arrived late and was not in the bank by the end of the quarter.`,
    );
  if (debt > carry.debt) notes.push("You ran out of cash and needed an emergency loan.");
  if (fillRate > currentPracticeFillRate + 0.1)
    notes.push(
      `Your venture filled ${Math.round((fillRate - currentPracticeFillRate) * 100)} percentage points more orders than the companies would have managed on their own.`,
    );
  if (fillRate < currentPracticeFillRate)
    notes.push("Your venture did worse than the companies' current practice in this crisis.");

  return {
    stage: crisis.id,
    designVersion,
    decisionId: option?.id ?? decisionId,
    clientsStart: carry.clients,
    clientsEnd,
    revenue,
    costs: costs + latePayments,
    cashStart,
    cashEnd: cash,
    debt,
    fillRate,
    currentPracticeFillRate,
    workerProtection: workerScore(design, exp, effect),
    foodAccess: clamp(
      fillRate +
        PRIORITY_ACCESS[design.priority] +
        (design.model === "partnership" ? 0.05 : 0) +
        (effect.access ?? 0),
    ),
    unfilledOrders: round(
      carry.clients * crisis.surge * (1 - fillRate) * months * ORDERS_PER_CLIENT_MONTH,
    ),
    exposures: exp,
    commonMode,
    notes,
  };
}

/** Clients won back between crises when a revised design is more attractive. */
export function regainClients(design: Design, clientsEnd: number) {
  const potential = round(design.targetClients * adoption(design));
  return potential > clientsEnd
    ? clientsEnd + round((potential - clientsEnd) * 0.3)
    : Math.min(clientsEnd, Math.max(potential, 0));
}

/** Setup cost of building blocks added since the previous design version. */
export function addedSetupCost(prev: Design, next: Design) {
  return next.levers
    .filter((id) => !prev.levers.includes(id))
    .reduce((s, id) => s + (LEVER_BY_ID[id]?.setupCost ?? 0), 0);
}

/** Next stage the team has to play, or null when all four crises are done. */
export function nextStage(team: Team) {
  const order = ["baseline", "pandemic", "war", "slowdown", "ai"] as const;
  return order.find((s) => !team.results.some((r) => r.stage === s)) ?? null;
}

/** Plays the next crisis for a team with its current design, carrying cash and clients forward. */
export function playCrisis(team: Team, crisisId: Crisis["id"], decisionId: string): StageResult {
  const design = currentDesign(team);
  const prev = lastResult(team);
  if (!prev) throw new Error("Play the ordinary quarter first");
  const prevDesign = team.designs[prev.designVersion] ?? design;
  const clients = regainClients(design, prev.clientsEnd);
  return runCrisis(
    design,
    CRISIS_BY_ID[crisisId],
    decisionId,
    { cash: prev.cashEnd, debt: prev.debt, clients },
    team.seed,
    addedSetupCost(prevDesign, design),
    team.designs.length - 1,
  );
}

export type Scorecard = {
  monthlyMargin: number;
  netCash: number;
  resilience: number;
  practice: number;
  workers: number;
  access: number;
  clientsKept: number;
  revisions: number;
  learning: number;
};

/** Summary numbers the jury sees next to each proposal. */
export function scorecard(team: Team): Scorecard | null {
  const base = team.results.find((r) => r.stage === "baseline");
  const crises = team.results.filter((r) => r.stage !== "baseline");
  if (!base || crises.length === 0) return null;
  const avg = (f: (r: StageResult) => number) =>
    crises.reduce((s, r) => s + f(r), 0) / crises.length;
  const last = lastResult(team) ?? base;
  const gains = crises.map((r) => r.fillRate - r.currentPracticeFillRate);
  return {
    monthlyMargin: round((base.revenue - base.costs) / 3),
    netCash: last.cashEnd - last.debt,
    resilience: avg((r) => r.fillRate),
    practice: avg((r) => r.currentPracticeFillRate),
    workers: avg((r) => r.workerProtection),
    access: avg((r) => r.foodAccess),
    clientsKept: base.clientsStart === 0 ? 0 : last.clientsEnd / base.clientsStart,
    revisions: team.revisions.filter((r) => r.reflection.trim().length >= 20).length,
    // Improvement over current practice from the first to the last crisis played.
    learning: gains.length > 1 ? (gains[gains.length - 1] ?? 0) - (gains[0] ?? 0) : 0,
  };
}
