import { cn } from "@/lib/utils";

/**
 * The steps of a simulation as stops on a line. The part already travelled is
 * lit. With `onSelect`, every stop is a button.
 */
export function FlowChain({
  steps,
  activeIndex,
  orientation = "vertical",
  onSelect,
}: {
  steps: string[];
  activeIndex: number;
  /** Horizontal only applies where there is width for it. */
  orientation?: "vertical" | "horizontal";
  onSelect?: (index: number) => void;
}) {
  const horizontal = orientation === "horizontal";

  return (
    <ol className={cn("flex flex-col", horizontal && "lg:flex-row")}>
      {steps.map((step, index) => {
        const active = index === activeIndex;
        const last = index === steps.length - 1;
        const labelClass = cn(
          "block leading-snug transition-colors duration-300",
          active
            ? "font-semibold text-foreground"
            : index < activeIndex
              ? "text-foreground"
              : "text-muted-foreground",
        );
        return (
          <li
            key={step}
            aria-current={active ? "step" : undefined}
            className={cn(
              "group relative pl-10",
              !last && "pb-6",
              horizontal && "lg:pb-0 lg:pl-0 lg:pr-4 lg:pt-10",
              horizontal && !last && "lg:flex-1",
            )}
          >
            {last ? null : (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute left-2 top-3 h-full w-2 transition-colors duration-300",
                  index < activeIndex ? "bg-route" : "bg-track",
                  horizontal && "lg:left-3 lg:top-2 lg:h-2 lg:w-full",
                )}
              />
            )}
            <span
              aria-hidden="true"
              className="station absolute left-0 top-0 h-6 w-6 group-hover:has-[+button]:border-route"
              data-state={active ? "active" : "idle"}
            />
            {onSelect ? (
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(index)}
                className={cn(
                  labelClass,
                  "cursor-pointer text-left before:absolute before:-inset-y-1 before:inset-x-0 hover:text-foreground",
                )}
              >
                {step}
              </button>
            ) : (
              <span className={labelClass}>{step}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
