// Compare two backup designs under the same four shocks.
import { CRISES, type Team } from "./model.ts";
import { blankDesign } from "./proposals.ts";
import { runBaseline, playCrisis } from "./engine.ts";

for (const backup of ["diesel-backup", "solar-cold"]) {
  const design = {
    ...blankDesign(), name: "Shared cold storage",
    companyIds: ["dairy-coop", "bakery"],
    problemIds: ["dairy-supervisor", "bakery-staff"],
    levers: ["relief-pool", "cross-training", backup],
    price: 800, targetClients: 12, capacity: 20,
  };
  const team: Team = {
    id: "demo", name: "Demo", members: "", seed: "outlast-01",
    createdAt: "", designs: [design], results: [runBaseline(design)],
    revisions: [], pitch: "", ask: "",
  };
  for (const crisis of CRISES) {
    // Use the first decision each time to keep the comparison reproducible.
    team.results.push(playCrisis(team, crisis.id, crisis.decision.options[0]!.id));
  }
  console.log(backup);
  console.table(team.results.map(r => ({
    stage: r.stage, cash: r.cashEnd, debt: r.debt,
    missed: r.unfilledOrders, dependencies: r.commonMode.map(d => d.dependency).join(", "),
  })));
}
