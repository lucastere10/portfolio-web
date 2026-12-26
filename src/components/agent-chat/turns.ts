import type { ChatEntry } from "./use-agent-chat";

/** One question and what came back. No answer yet while the agent is on it. */
export type Turn = { id: string; question: string; answer?: ChatEntry };

/** The messages in pairs, oldest first. */
export function toTurns(messages: ChatEntry[]): Turn[] {
  const turns: Turn[] = [];
  for (const message of messages) {
    const last = turns.at(-1);
    if (message.role === "user") {
      turns.push({ id: message.id, question: message.content });
    } else if (last) {
      last.answer = message;
    }
  }
  return turns;
}

const plain = (text: string) => text.trim().toLocaleLowerCase();

/** Suggestions that were not asked yet, so the conversation has where to go. */
export function questionsLeft(
  suggestions: string[],
  turns: Turn[],
  count: number,
): string[] {
  const asked = new Set(turns.map(({ question }) => plain(question)));
  return suggestions
    .filter((question) => !asked.has(plain(question)))
    .slice(0, count);
}
