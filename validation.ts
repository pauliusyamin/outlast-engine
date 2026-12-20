import { COMPANIES, LEVERS, PRIORITY_RULES, VENTURE_MODELS, type Design } from "./model.ts";

export function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function selection(ids: string[], allowed: string[], field: string) {
  if (!strings(ids) || new Set(ids).size !== ids.length || ids.some(id => !allowed.includes(id)))
    throw new Error(`Invalid or duplicate ${field}`);
}

export function validateDesign(d: Design) {
  if (!d || !strings([d.name, d.customer, d.proposition]) ||
      !VENTURE_MODELS.some(m => m.id === d.model) || !PRIORITY_RULES.some(p => p.id === d.priority))
    throw new Error("Invalid design");
  if (![d.capacity, d.targetClients].every(n => Number.isSafeInteger(n) && n >= 0) ||
      !Number.isFinite(d.price) || d.price < 0)
    throw new Error("Invalid price, client count or capacity");
  selection(d.levers, LEVERS.map(l => l.id), "component");
  selection(d.companyIds, COMPANIES.map(c => c.id), "company");
  const problems = COMPANIES.filter(c => d.companyIds.includes(c.id)).flatMap(c => c.problems);
  selection(d.problemIds, problems.map(p => p.id), "problem");
}
