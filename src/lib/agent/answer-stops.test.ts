import { describe, expect, it } from "vitest";
import { answerStops } from "./answer-stops";

const names = new Map([
  ["work/ai-agents-adk", "Agentes de IA com ADK"],
  ["work/gpos-payment-system", "Pagamentos PIX e cartão para terminais"],
  ["work/payment-integration-platform", "Integração de pagamentos com Stripe"],
  ["work/budget-diarization-platform", "Orçamento mensal dividido por dia"],
  ["projects/passanota", "PassaNota"],
  ["projects/drop", "Drop"],
]);
const all = [...names.keys()];

describe("answerStops", () => {
  it("lights only what the answer talks about, in its order", () => {
    const message =
      "Em **Integração de pagamentos com Stripe**, cuidei do checkout. Veja também [PIX](/work/gpos-payment-system).";
    expect(answerStops(message, all, names)).toEqual([
      "work/payment-integration-platform",
      "work/gpos-payment-system",
    ]);
  });

  it("reads links in both languages, even outside the matches", () => {
    expect(
      answerStops("See [PassaNota](/en/projects/passanota).", [], names),
    ).toEqual(["projects/passanota"]);
  });

  it("does not take part of a word, or a name that is not a match", () => {
    expect(answerStops("Um Dropdown simples", all, names)).toEqual([]);
    expect(answerStops("Drop é uma palavra", [], names)).toEqual([]);
    expect(answerStops("Uso o Drop.", all, names)).toEqual(["projects/drop"]);
  });

  it("lights nothing when the answer names no page", () => {
    expect(answerStops("Não falo sobre o tempo.", all, names)).toEqual([]);
  });
});
