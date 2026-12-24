import { DiagramGlyph } from "@/components/diagram/diagram-glyph";
import { LineStop } from "@/components/route-map/line-stop";
import { stopTime, when } from "@/lib/motion";
import type { WorkSummary } from "@/content/schemas";
import { Link } from "@/i18n/navigation";

/** One case, as a stop of its line. The mark is the shape of its system. */
export function CaseRow({
  item,
  first,
  last,
  order,
}: {
  item: WorkSummary;
  first: boolean;
  last: boolean;
  order: number;
}) {
  return (
    <li className="group/stop relative" style={when(stopTime(order))}>
      <LineStop y="1.625rem" first={first} last={last} order={order} />
      <Link
        href={`/work/${item.slug}`}
        className="grid gap-x-8 py-3 pl-11 md:grid-cols-[minmax(0,1fr)_9rem] md:items-center"
      >
        <span className="m-rise">
          <h3 className="title-2 !text-[1.375rem] transition-colors group-hover/stop:text-brand">
            {item.name}
          </h3>
          <span className="mt-0.5 block max-w-[56ch] text-muted-foreground">
            {item.tagline}
          </span>
          <span className="label mt-1 block low:hidden">
            {item.stack.slice(0, 4).join(", ")}
          </span>
        </span>
        {item.diagram ? (
          <span className="hidden md:block">
            <DiagramGlyph diagram={item.diagram} />
          </span>
        ) : null}
      </Link>
    </li>
  );
}
