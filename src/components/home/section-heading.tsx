import type { ReactNode } from "react";

export function SectionHeading({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-12">
      <div>
        <h2 className="title-1">{title}</h2>
        <p className="mt-2 max-w-[72ch] text-muted-foreground">{body}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
