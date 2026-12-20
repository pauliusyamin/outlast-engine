import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { adoption, exposures, nextStage, playCrisis, problemFit, runBaseline, runCrisis, scorecard } from "./engine.ts";
import { CRISES, CRISIS_BY_ID, type Design, type Team } from "./model.ts";
import { blankDesign, juryAverage, parseProposal, proposalFile } from "./proposals.ts";

const design = (over: Partial<Design> = {}): Design => ({
  ...blankDesign(),
  name: "Test venture",
  companyIds: ["dairy-coop", "bakery"],
  problemIds: ["dairy-supervisor", "bakery-staff"],
  levers: ["relief-pool", "cross-training"],
  price: 800,
  targetClients: 12,
  capacity: 20,
  ...over,
});

function playAll(d: Design, seed = "seed-1"): Team {
  const team: Team = { id: "t", name: "T", members: "", seed, createdAt: "", designs: [d], results: [runBaseline(d)], revisions: [], pitch: "", ask: "" };
  for (const c of CRISES) team.results.push(playCrisis(team, c.id, c.decision.options[0]!.id));
  return team;
}

describe("simulation engine", () => {
  it("is deterministic for the same design, decisions and seed", () => {
    assert.deepEqual(playAll(design()).results, playAll(design()).results);
  });

  it("varies shocks slightly between seeds", () => {
    const a = playAll(design(), "a").results.map(r => r.fillRate);
    const b = playAll(design(), "b").results.map(r => r.fillRate);
    assert.notDeepEqual(a, b);
  });

  it("signs up fewer clients when the price is far above what companies can pay", () => {
    assert.ok(adoption(design({ price: 4000 })) < adoption(design({ price: 600 })));
  });

  it("measures how many chosen problems the building blocks address", () => {
    assert.equal(problemFit(design()), 1);
    assert.equal(problemFit(design({ levers: ["diesel-backup"] })), 0);
  });

  it("does better than current practice in a pandemic with staff protection and enough capacity", () => {
    const r = runCrisis(design({ levers: ["relief-pool", "cross-training", "sick-pay"] }), CRISIS_BY_ID.pandemic, "split-shifts", { cash: 50000, debt: 0, clients: 10 }, "s");
    assert.ok(r.fillRate !== null && r.fillRate > r.currentPracticeFillRate);
  });

  it("leaves orders unfilled when capacity cannot cover the surge", () => {
    const enough = runCrisis(design({ capacity: 40 }), CRISIS_BY_ID.pandemic, "split-shifts", { cash: 50000, debt: 0, clients: 12 }, "s");
    const short = runCrisis(design({ capacity: 6 }), CRISIS_BY_ID.pandemic, "split-shifts", { cash: 50000, debt: 0, clients: 12 }, "s");
    assert.ok(short.fillRate !== null && enough.fillRate !== null && short.fillRate < enough.fillRate);
    assert.ok(short.unfilledOrders > enough.unfilledOrders);
  });

  it("flags a backup that depends on what the crisis knocked out", () => {
    const { commonMode } = exposures(design({ levers: ["diesel-backup"] }), CRISIS_BY_ID.war);
    assert.partialDeepStrictEqual(commonMode, [{ leverId: "diesel-backup", dependency: "fuel" }]);
    // Solar storage has no fuel dependency, so it keeps more energy protection in a war.
    const diesel = exposures(design({ levers: ["diesel-backup"] }), CRISIS_BY_ID.war).exposures.energy;
    const solar = exposures(design({ levers: ["solar-cold"] }), CRISIS_BY_ID.war).exposures.energy;
    assert.ok(solar < diesel);
  });

  it("makes a platform add software exposure", () => {
    const without = exposures(design({ levers: [] }), CRISIS_BY_ID.ai).exposures.digital;
    const withPlatform = exposures(design({ levers: ["platform"] }), CRISIS_BY_ID.ai).exposures.digital;
    assert.ok(withPlatform > without);
  });

  it("takes an emergency loan instead of letting cash go negative", () => {
    const r = runCrisis(design(), CRISIS_BY_ID.war, "go-local", { cash: 0, debt: 0, clients: 2 }, "s");
    assert.ok(r.cashEnd >= 0);
    assert.ok(r.debt > 0);
  });

  it("plays the stages in order and produces a scorecard at the end", () => {
    const team = playAll(design());
    assert.equal(nextStage(team), null);
    const card = scorecard(team);
    assert.notEqual(card, null);
    assert.ok(card!.resilience > 0);
    assert.ok(card!.resilience <= 1);
  });
});

describe("proposals and jury", () => {
  it("round-trips a proposal file and rejects other JSON", () => {
    const team = playAll(design());
    assert.deepEqual(parseProposal(JSON.stringify(proposalFile(team))), team);
    assert.equal(typeof parseProposal('{"hello":1}'), "string");
    assert.equal(typeof parseProposal("not json"), "string");
  });

  it("averages each juror's mean score", () => {
    const scores = { viability: 5, resilience: 5, workers: 5, access: 5, learning: 5 };
    const avg = juryAverage(
      [
        { juror: "a", teamId: "t", scores, comment: "", at: "" },
        { juror: "b", teamId: "t", scores: { ...scores, viability: 1, resilience: 1, workers: 1, access: 1, learning: 1 }, comment: "", at: "" },
      ],
      "t",
    );
    assert.equal(avg, 3);
    assert.equal(juryAverage([], "t"), null);
  });
});
