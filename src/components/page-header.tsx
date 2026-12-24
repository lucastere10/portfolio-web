import type { ReactNode } from "react";

export function PageHeader({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children?: ReactNode;
}) {
  return (
    <header>
      <h1 className="title-1 max-w-[20ch]">{title}</h1>
      {intro ? (
        <p className="lead mt-2 max-w-[80ch] low:text-base text-muted-foreground">
          {intro}
        </p>
      ) : null}
      {children}
    </header>
  );
}
