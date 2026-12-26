import { describe, expect, it } from "vitest";
import { questionsLeft, toTurns } from "./turns";
import type { ChatEntry } from "./use-agent-chat";

const user = (id: string, content: string): ChatEntry => ({
  id,
  role: "user",
  content,
});
const agent = (id: string, content: string, retry?: string): ChatEntry => ({
  id,
  role: "assistant",
  content,
  retry,
});

describe("turns of the conversation", () => {
  it("pairs each question with its answer, oldest first", () => {
    const turns = toTurns([
      user("u1", "Uma?"),
      agent("a1", "Sim."),
      user("u2", "Outra?"),
      agent("a2", "Também."),
    ]);
    expect(
      turns.map(({ question, answer }) => [question, answer?.content]),
    ).toEqual([
      ["Uma?", "Sim."],
      ["Outra?", "Também."],
    ]);
  });

  it("leaves the last question open while the agent is on it", () => {
    const turns = toTurns([
      user("u1", "Uma?"),
      agent("a1", "Sim."),
      user("u2", "Outra?"),
    ]);
    expect(turns).toHaveLength(2);
    expect(turns[1].answer).toBeUndefined();
  });

  it("keeps what to send again with a failed answer", () => {
    const [turn] = toTurns([
      user("u1", "Uma?"),
      agent("e1", "Falhou.", "Uma?"),
    ]);
    expect(turn.answer?.retry).toBe("Uma?");
  });

  it("suggests only what was not asked yet", () => {
    const turns = toTurns([user("u1", " quais projetos? ")]);
    const suggestions = ["Quais projetos?", "Pagamentos?", "Agentes?"];
    expect(questionsLeft(suggestions, turns, 2)).toEqual([
      "Pagamentos?",
      "Agentes?",
    ]);
    expect(questionsLeft(suggestions, turns, 1)).toEqual(["Pagamentos?"]);
  });
});
