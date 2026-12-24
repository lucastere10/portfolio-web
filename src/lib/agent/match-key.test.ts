import { describe, expect, it } from "vitest";
import { matchKey } from "./match-key";

describe("matchKey", () => {
  it("reads the page path the agent sends", () => {
    expect(matchKey({ type: "project", slug: "/work/ai-agents-adk" })).toBe(
      "work/ai-agents-adk",
    );
    expect(matchKey({ type: "personal_project", slug: "/projects/drop" })).toBe(
      "projects/drop",
    );
    expect(matchKey({ type: "lab", slug: "/labs/mcp-explorer" })).toBe(
      "labs/mcp-explorer",
    );
  });

  it("accepts the bare slug", () => {
    expect(matchKey({ type: "project", slug: "ai-agents-adk" })).toBe(
      "work/ai-agents-adk",
    );
  });
});
