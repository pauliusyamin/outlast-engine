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
    team,
  };
}

/** Accepts a proposal file; returns an error message instead of throwing. */
export function parseProposal(text: string): Team | string {
  try {
    const data = JSON.parse(text) as Partial<ProposalFile>;
    if (data.kind !== "foodshield-proposal" || !data.team?.id || !Array.isArray(data.team.results))
      return "This is not an Outlast Project proposal file.";
    return data.team as Team;
  } catch {
    return "The file could not be read as JSON.";
  }
}

/** Mean of every juror's mean score for a team (1–5), or null when nobody has scored it. */
export function juryAverage(jury: JuryScore[], teamId: string): number | null {
  const mine = jury.filter((j) => j.teamId === teamId);
  if (mine.length === 0) return null;
  const perJuror = mine.map(
    (j) => JURY_CRITERIA.reduce((s, c) => s + (j.scores[c.id] ?? 0), 0) / JURY_CRITERIA.length,
  );
  return perJuror.reduce((s, v) => s + v, 0) / perJuror.length;
}
