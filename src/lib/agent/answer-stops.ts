const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Where a whole word or path first shows up in the text, or -1. */
const findPath = (text: string, path: string) =>
  text.search(new RegExp(`${escape(path)}(?![\\w-])`, "u"));
const findName = (text: string, name: string) =>
  text.search(
    new RegExp(`(?<![\\p{L}\\d])${escape(name)}(?![\\p{L}\\d])`, "u"),
  );

/**
 * The stations an answer leads to, in the order it talks about them. The search
 * of the agent returns more than what ends up in the text, and an answer about
 * something else has none: the map shows what the visitor is reading.
 */
export function answerStops(
  message: string,
  /** Keys of what the search of the agent found. */
  matches: string[],
  /** Name of each station of the map, by key: "work/ai-agents-adk". */
  names: ReadonlyMap<string, string>,
): string[] {
  const found = new Set(matches);
  const cited = [...names].flatMap(([key, name]) => {
    const places = [
      findPath(message, `/${key}`),
      /* A name alone could be a common word, so it has to be a match too. */
      found.has(key) ? findName(message, name) : -1,
    ].filter((place) => place >= 0);
    return places.length > 0 ? [{ key, place: Math.min(...places) }] : [];
  });

  return cited.sort((a, b) => a.place - b.place).map(({ key }) => key);
}
