import { test } from "node:test";
import assert from "node:assert/strict";
import { start, advance, restore, summary } from "./session.ts";
import { CRISES } from "../model.ts";

const setup = { name: "Rye", plan: 1, price: 750, capacity: 16 };
const date = "2026-01-01";
const move = { decision: "pay-home", add: "sick-pay", reason: "Protect the team" };

test("one to six teams share shocks, complete the pilot and restore with their action", () => {
  for (const n of [1,2,6]) {
    const teams = Array.from({length:n}, (_,i) => ({...setup, name:"Team "+i,
      plan:i%3, capacity:i%2 ? 6 : 30, price:i%2 ? 1200 : 400}));
    let s = start("Test", teams, "same", date);
    assert.throws(() => summary(s.teams[0]));
    for (const [i,c] of CRISES.entries()) {
      s = advance(s, teams.map((_,j) => ({ ...move, decision:c.decision.options[j%3].id,
        add:i ? "" : "sick-pay" })));
      assert.deepEqual(restore(JSON.stringify(s)), s);
    }
    s.action = "Practise cover for a missing supervisor";
    assert.deepEqual(restore(JSON.stringify(s)), s);
    assert.equal(new Set(s.teams.map(t => summary(t).practice)).size, 1);
    assert.throws(() => advance(s, [move]));
  }
});

test("bad setup or incomplete moves never commit a partial round", () => {
  assert.throws(() => start("Test", [setup,setup], "same", date));
  assert.throws(() => start("Test", [{...setup,price:5000}], "same", date));
  const s = start("Test", [setup,{ ...setup,name:"A" }], "same", date);
  const old = structuredClone(s);
  for (const patch of [{ decision:"oops" }, { add:"solar-cold" }, { reason:" " }])
    assert.throws(() => advance(s,[move,{...move,...patch}]));
  assert.throws(() => advance(s,[move]));
  assert.deepEqual(s,old);
});

test("rebuild workshop choices before accepting a saved balance", () => {
  const s = advance(start("Test", [setup], "same", date), [move]);
  s.teams[0].results[1].cashEnd++;
  assert.throws(() => restore(JSON.stringify(s)));
});
