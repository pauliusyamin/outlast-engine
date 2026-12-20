import { replay } from "./engine.ts";
import { ENGINE_VERSION, type Design, type Team } from "./model.ts";

export const JURY_CRITERIA = [
  {
    id: "viability",
    name: "Pays its way",
    detail: "Customers would pay for it in an ordinary week.",
  },
  {
    id: "resilience",
    name: "Keeps food moving",
    detail: "It held up across the four crises, better than current practice.",
  },
  {
    id: "workers",
    name: "Protects workers",
    detail: "Workers are safe and have a say when things go wrong.",
  },
  {
    id: "access",
    name: "Fair access",
    detail: "People and buyers who depend on it most are served first.",
  },
  {
    id: "learning",
    name: "Learned and improved",
    detail: "The team changed its design for good reasons after each crisis.",
  },
] as const;
export type CriterionId = (typeof JURY_CRITERIA)[number]["id"];

export type JuryScore = {
  juror: string;
  teamId: string;
  scores: Record<CriterionId, number>;
  comment: string;
  at: string;
};

export function blankDesign(): Design {
  return {
    name: "",
    model: "service",
    companyIds: [],
    problemIds: [],
    customer: "",
    proposition: "",
    price: 700,
    targetClients: 12,
    capacity: 12,
    levers: [],
    priority: "essential-first",
  };
}

export type ProposalFile = {
  kind: "foodshield-proposal";
  engine: string;
  exportedAt: string;
  team: Team;
};

export function proposalFile(team: Team): ProposalFile {
  return {
    kind: "foodshield-proposal",
    engine: ENGINE_VERSION,
    exportedAt: new Date().toISOString(),
    team: replay(team),
  };
}

/** Accepts a proposal file; returns an error message instead of throwing. */
export function parseProposal(text: string): Team | string {
  let data: Partial<ProposalFile>;
  try {
    data = JSON.parse(text);
  } catch {
    return "The file could not be read as JSON.";
  }
  if (data?.kind !== "foodshield-proposal" || !data.team ||
      typeof data.exportedAt !== "string" || !Number.isFinite(Date.parse(data.exportedAt)))
    return "This is not an Outlast Project proposal file.";
  if (data.engine !== ENGINE_VERSION)
    return "Incompatible engine version. Open the file with its original engine.";
  try {
    return replay(data.team);
  } catch {
    return "The team history is invalid or its results differ from replay.";
  }
}

/** One active ballot per juror and team. Resolve replacements before averaging. */
export function juryAverage(jury: JuryScore[], teamId: string): number | null {
  const seen = new Set<string>();
  let total = 0;
  for (const ballot of jury) {
    if (ballot.teamId !== teamId) continue;
    const id = ballot.juror.trim();
    if (!id || seen.has(id)) throw new Error("Missing or duplicate juror");
    seen.add(id);
    for (const { id } of JURY_CRITERIA) {
      const value = ballot.scores?.[id];
      if (!Number.isFinite(value) || value < 1 || value > 5)
        throw new Error("Every criterion needs a score from 1 to 5");
      total += value;
    }
  }
  return seen.size ? total / (seen.size * JURY_CRITERIA.length) : null;
}
