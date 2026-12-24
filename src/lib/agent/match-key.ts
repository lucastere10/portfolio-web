import type { AgentProjectMatch } from "./types";

const SECTION: Record<AgentProjectMatch["type"], string> = {
  project: "work",
  personal_project: "projects",
  lab: "labs",
};

/**
 * Station of an item found by the agent: "work/ai-agents-adk". The agent sends
 * the slug as the path of the page ("/work/ai-agents-adk").
 */
export function matchKey({
  type,
  slug,
}: Pick<AgentProjectMatch, "type" | "slug">): string {
  return `${SECTION[type]}/${slug.split("/").at(-1)}`;
}
