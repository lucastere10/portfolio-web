import { Fragment } from "react";
import { LineMark } from "@/components/route-map/line-stop";
import type { LineId, RouteLine } from "@/content/route-map";
import { when } from "@/lib/motion";

/** Seconds between one word and the next, and between two names of lines. */
const WORD_STEP = 0.07;
const LINE_STEP = 0.08;
/** From the last word to the full stops, which arrive as stations. */
const STOP_AFTER = 0.35;

/**
 * The headline comes up word by word from behind its own lines. The full stops
 * are the last to arrive, one after the other.
 */
export function Headline({
  sentences,
  start,
}: {
  sentences: string[];
  start: number;
}) {
  const lines = sentences.map((sentence) => ({
    words: sentence.replace(/\.$/, "").split(" "),
    stop: sentence.endsWith("."),
  }));
  const total = lines.reduce((sum, { words }) => sum + words.length, 0);

  return (
    <h1 className="headline">
      {lines.map(({ words, stop }, line) => {
        const before = lines
          .slice(0, line)
          .reduce((sum, { words }) => sum + words.length, 0);
        return (
          <span key={line} className="block">
            {words.map((word, i) => (
              <Fragment key={i}>
                {i > 0 ? " " : null}
                <span
                  className="m-unmask inline-block"
                  style={when(start + (before + i) * WORD_STEP)}
                >
                  {word}
                  {stop && i === words.length - 1 ? (
                    <span
                      className="m-stop inline-block"
                      style={when(
                        start + total * WORD_STEP + STOP_AFTER + line * 0.15,
                      )}
                    >
                      .
                    </span>
                  ) : null}
                </span>
              </Fragment>
            ))}{" "}
          </span>
        );
      })}
    </h1>
  );
}

/**
 * The lines of the map as a legend: what each colour is, which is also what I
 * work with. The mouse over a name shows its line on the map.
 */
export function LineLegend({
  label,
  lines,
  start,
  onHighlight,
  className,
}: {
  label: string;
  lines: RouteLine[];
  start: number;
  onHighlight: (line: LineId | null) => void;
  className?: string;
}) {
  return (
    <ul aria-label={label} className={className}>
      {lines.map(({ id, name }, i) => (
        <li
          key={id}
          onPointerEnter={() => onHighlight(id)}
          onPointerLeave={() => onHighlight(null)}
          className="m-wipe flex items-center gap-2"
          style={when(start + i * LINE_STEP, 0.6)}
        >
          <LineMark line={id} />
          {name}
        </li>
      ))}
    </ul>
  );
}
