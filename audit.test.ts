import { test } from "node:test";
import assert from "node:assert/strict";
import { addedSetupCost, nextStage, playCrisis, runBaseline, runCrisis, scorecard } from "./engine.ts";
import { CRISES, CRISIS_BY_ID as C, type Design, type Team } from "./model.ts";
import { blankDesign, juryAverage, parseProposal, proposalFile } from "./proposals.ts";

const diesel: Design = {
  ...blankDesign(), name: "Shared cold storage", companyIds: ["dairy-coop", "bakery"],
  problemIds: ["dairy-supervisor", "bakery-staff"],
  levers: ["relief-pool", "cross-training", "diesel-backup"], price: 800, capacity: 20,
};
const solar = { ...diesel, levers: [...diesel.levers.slice(0, 2), "solar-cold"] };
const carry = { cash: 50000, debt: 0, clients: 10 };

function start(d = diesel): Team {
  return { id: "demo", name: "Demo", members: "", seed: "outlast-01", createdAt: "",
    designs: [d], results: [runBaseline(d)], revisions: [], pitch: "", ask: "" };
}

function finish(t = start(), path = 0) {
  for (const [i, c] of CRISES.entries()) {
    const option = c.decision.options[Math.floor(path / 3 ** i) % 3];
    t.results.push(playCrisis(t, c.id, option.id));
  }
  return t;
}

test("all 162 example paths replay, reconcile cash and preserve bounds", () => {
  for (const d of [diesel, solar]) {
    for (let path = 0; path < 81; path++) {
      const t = finish(start(d), path);
      assert.deepEqual(parseProposal(JSON.stringify(proposalFile(t))), t);
      assert.equal(nextStage(t), null);
      for (const [i, r] of t.results.entries()) {
        const prev = t.results[i - 1];
        assert.equal(r.collections, r.revenue - r.receivables + (prev?.receivables ?? 0));
        assert.equal(r.cashEnd, r.cashStart + r.collections - r.costs + r.decisionCash + r.loanPrincipal);
        assert.equal(r.debt, (prev?.debt ?? 0) + r.loanPrincipal + r.borrowingCost);
        for (const n of [r.debt, r.cashEnd, r.clientsEnd, r.unfilledOrders, r.receivables])
          assert.ok(Number.isSafeInteger(n) && n >= 0);
        for (const rate of [r.fillRate, r.foodAccess, r.workerProtection, r.currentPracticeFillRate])
          assert.ok(rate !== null && rate >= 0 && rate <= 1);
      }
    }
  }
});

test("v0.2.0 example balances and collection schedule", () => {
  const t = finish();
  assert.deepEqual(t.results.map(r => r.cashEnd - r.debt), [34500, 15935, -8264, -27037, -52026]);
  assert.deepEqual(finish(start(solar)).results.map(r => r.cashEnd - r.debt),
    [14900, -3548, -30025, -50142, -74220]);
  const [, , war, slowdown, ai] = t.results;
  assert.ok(war.receivables > 0 && slowdown.receivables > 0);
  assert.equal(ai.collections, ai.revenue + slowdown.receivables);
  assert.equal(ai.receivables, 0);
});

test("invalid design selections and amounts fail before simulation", () => {
  for (const change of [{ capacity: -100 }, { price: Infinity }, { price: NaN }, { targetClients: 2.5 },
    { levers: ["unknown"] }, { companyIds: ["unknown"] }, { problemIds: ["unknown"] },
    { companyIds: ["bakery"] }, { levers: ["cross-training", "cross-training"] }]) {
    const d = { ...diesel, ...change };
    assert.throws(() => runBaseline(d));
    assert.throws(() => addedSetupCost(diesel, d));
    assert.throws(() => runCrisis(d, C.war, "go-local", carry, "s"));
  }
});

test("reject skipped, repeated, unknown and post-completion decisions", () => {
  const t = start();
  assert.equal(scorecard(t), null);
  assert.throws(() => playCrisis(t, "ai", "retrain"));
  assert.throws(() => playCrisis(t, "pandemic", "typo"));
  t.results.push(playCrisis(t, "pandemic", "pay-home"));
  assert.equal(scorecard(t), null);
  assert.throws(() => playCrisis(t, "pandemic", "pay-home"));
  assert.throws(() => playCrisis(finish(), "ai", "retrain"));
});

test("reject incompatible, malformed and edited files before jury use", () => {
  const f = proposalFile(finish());
  const reject = (input: unknown) => assert.equal(typeof parseProposal(JSON.stringify(input)), "string");
  reject({ ...f, engine: "engine-0.1.0" });
  reject({ ...f, team: { id: "t", results: [] } });
  reject({ ...f, team: { ...start(), submittedAt: "now" } });
  for (const patch of [{ decisionId: "typo" }, { stage: "ai" }, { designVersion: 4 },
    { fillRate: 0.99 }, { cashEnd: 99999 }]) {
    const copy = structuredClone(f);
    Object.assign(copy.team.results[1], patch);
    reject(copy);
    assert.throws(() => scorecard(copy.team));
  }
});

test("empty demand earns no delivery credit or surcharge", () => {
  const t = finish(start({ ...diesel, price: 5000 }));
  assert.equal(scorecard(t), null);
  for (const r of t.results) {
    assert.equal(r.fillRate, null);
    assert.equal(r.foodAccess, null);
    assert.ok(!r.notes.some(n => n.includes("percentage points")));
  }
  const r = runCrisis(diesel, C.war, "surcharge", { ...carry, clients: 0 }, "s");
  assert.equal(r.revenue, 0);
  assert.equal(r.cashEnd, carry.cash - r.costs);
});

test("all decisions respect scarce capacity", () => {
  for (const c of CRISES) for (const o of c.decision.options) for (const capacity of [0, 1, 6]) {
    const r = runCrisis({ ...diesel, capacity }, c, o.id, { ...carry, clients: 21 }, "s");
    assert.ok(r.fillRate! * r.clientsStart * c.surge <= capacity + 1e-10);
  }
});

test("price match, prompt-payment terms and sub-normal war volume", () => {
  const ai = runCrisis(diesel, C.ai, "match-price", carry, "s");
  assert.equal(ai.revenue, 8239);
  const war = runCrisis(diesel, C.war, "go-local", carry, "s");
  assert.equal(war.revenue, 17000);
  const discount = runCrisis(diesel, C.slowdown, "discount", carry, "s");
  assert.equal(discount.revenue, 12353);
  assert.equal(discount.receivables, Math.round(discount.revenue * 0.2 * discount.exposures.finance));
});

test("only service delivered above ordinary volume earns extra fees", () => {
  const crisis = { ...C.war, shocks: {}, failed: {}, surge: 2, revenue: 1 };
  for (const capacity of [5, 10, 15]) {
    const r = runCrisis({ ...diesel, capacity }, crisis, "go-local", carry, "s");
    const monthly = 800 * (10 + r.clientsEnd) / 2;
    const bonus = capacity === 15 ? 0.25 : 0;
    assert.equal(r.revenue, Math.round(3 * monthly * (0.7 + 0.3 * r.fillRate! + bonus)));
  }
});

test("growth, revisions and matched comparisons are separate", () => {
  assert.equal(scorecard(finish())?.revisionGain, null);
  const t = start();
  t.designs.push({ ...diesel, targetClients: 60, capacity: 60 });
  t.revisions.push({ version: 1, after: "baseline", at: "", changes: ["capacity"],
    reflection: "Expanding to serve a larger client base." });
  const card = scorecard(finish(t))!;
  assert.equal(card.clientBaseRatio, 3.5);
  assert.ok(card.revisionGain! > 0);
  assert.deepEqual(parseProposal(JSON.stringify(proposalFile(t))), t);
  const same = start();
  same.designs.push({ ...diesel });
  assert.equal(scorecard(finish(same))?.revisionGain, 0);
});

test("duplicate jurors and invalid or incomplete ballots are rejected", () => {
  const scores = { viability: 5, resilience: 5, workers: 5, access: 5, learning: 5 };
  const b = { teamId: "demo", juror: "A", scores, at: "", comment: "" };
  assert.throws(() => juryAverage([b, b], "demo"));
  assert.equal(juryAverage([b, { ...b, teamId: "other" }], "demo"), 5);
  for (const workers of [0, 8, NaN, undefined]) {
    const invalid = JSON.parse(JSON.stringify({ ...b, scores: { ...scores, workers } }));
    assert.throws(() => juryAverage([invalid], "demo"));
  }
});
