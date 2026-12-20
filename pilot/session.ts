import { CRISES, LEVERS, ENGINE_VERSION, type Team } from "../model.ts";
import { playCrisis, replay, runBaseline, scorecard } from "../engine.ts";
import { blankDesign } from "../proposals.ts";

export const plans = [
  { title: "Staff reserve", levers: ["relief-pool", "cross-training", "diesel-backup"] },
  { title: "Cold chain", levers: ["solar-cold", "cross-training", "offline-orders"] },
  { title: "Local network", levers: ["cross-training", "local-suppliers", "worker-voice"] },
];

export type Setup = { name: string; plan: number; price: number; capacity: number };
export type Move = { decision: string; add: string; reason: string };
export type Session = {
  engine: string; client: string; date: string; teams: Team[];
  rounds: Move[][]; action: string; owner: string; due: string;
};

function checkNames(values: string[]) {
  if (values.some(v => typeof v !== "string" || !v.trim() || v.length > 80) ||
      new Set(values.map(v => v.trim().toLowerCase())).size !== values.length)
    throw new Error("Use distinct team names and a workshop title.");
}

export function start(client: string, setups: Setup[], seed: string, date: string): Session {
  checkNames([client]);
  checkNames(setups.map(s => s.name));
  if (!seed || setups.length < 1 || setups.length > 6) throw new Error("Select one to six teams.");
  const teams = setups.map(({ name, plan, price, capacity }, i): Team => {
    if (!Number.isInteger(plan) || !plans[plan] || !Number.isInteger(price) || price < 400 ||
        price > 1200 || !Number.isInteger(capacity) || capacity < 6 || capacity > 30)
      throw new Error("Use a fee of €400–1,200 and capacity of 6–30.");
    const design = { ...blankDesign(), name, companyIds: ["dairy-coop", "bakery"],
      problemIds: ["dairy-supervisor", "bakery-staff", "dairy-cold", "bakery-flour"],
      levers: [...plans[plan].levers], price, targetClients: 20, capacity };
    return { id: String(i + 1), name, seed, createdAt: date, members: "", designs: [design],
      results: [runBaseline(design)], revisions: [], pitch: "", ask: "" };
  });
  return { engine: ENGINE_VERSION, client, date, teams, rounds: [], action: "", owner: "", due: "" };
}

export function advance(session: Session, moves: Move[]): Session {
  const crisis = CRISES[session.rounds.length];
  if (!crisis || moves.length !== session.teams.length) throw new Error("Invalid round.");
  const teams = session.teams.map((previous, i) => {
    const team = structuredClone(previous);
    const move = moves[i];
    if (typeof move.reason !== "string" || move.reason.trim().length < 5 || move.reason.length > 320 ||
        typeof move.add !== "string") throw new Error("Record a short rationale for each team.");
    if (move.add) {
      const current = team.designs.at(-1)!;
      const lever = LEVERS.find(l => l.id === move.add);
      if (!lever || current.levers.includes(move.add)) throw new Error("Choose a new investment.");
      team.revisions.push({ version: team.designs.length, reflection: move.reason,
        after: team.results.at(-1)!.stage, changes: [lever.name], at: session.date });
      team.designs.push({ ...current, levers: [...current.levers, move.add] });
    }
    team.results.push(playCrisis(team, crisis.id, move.decision));
    return team;
  });
  return { ...session, teams, rounds: [...session.rounds, structuredClone(moves)] };
}

// Restore only sessions that can be reconstructed from the pilot's allowed choices.
export function restore(raw: string): Session {
  const s: Session = JSON.parse(raw);
  if (s.engine !== ENGINE_VERSION || !Array.isArray(s.rounds) || s.rounds.length > CRISES.length ||
      typeof s.date !== "string" || !Number.isFinite(Date.parse(s.date)) ||
      typeof s.teams[0].seed !== "string" || ![s.action, s.owner, s.due].every(x => typeof x === "string"))
    throw new Error("Incompatible workshop backup.");
  const setups = s.teams.map(t => {
    const d = t.designs[0];
    const plan = plans.findIndex(p => p.levers.join() === d.levers.join());
    return { name: t.name, price: d.price, capacity: d.capacity, plan };
  });
  let copy = start(s.client, setups, s.teams[0].seed, s.date);
  for (const moves of s.rounds) copy = advance(copy, moves);
  if (JSON.stringify(copy.teams) !== JSON.stringify(s.teams))
    throw new Error("Saved teams differ from replay.");
  return { ...copy, action: s.action, owner: s.owner, due: s.due };
}

export function summary(team: Team) {
  const checked = replay(team);
  const card = scorecard(checked);
  if (!card) throw new Error("Complete all rounds with demand to report outcomes.");
  return { ...card, missed: checked.results.slice(1).reduce((n, r) => n + r.unfilledOrders, 0) };
}
