import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Shared skeleton of case and project pages. */

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="-ml-1 inline-flex items-center gap-1.5 self-start py-1 font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft aria-hidden="true" className="h-4 w-4" />
      {label}
    </Link>
  );
}

/** Short facts in one row, above the columns of text. */
export function Facts({ children }: { children: ReactNode }) {
  return (
    <dl className="m-each mb-10 grid grid-cols-2 gap-x-10 gap-y-5 border-b border-border pb-6 lg:flex lg:gap-x-16 lg:pb-5">
      {children}
    </dl>
  );
}

/** The text of a page side by side, so that a screen holds all of it. */
export function Columns({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "m-each grid gap-x-12 gap-y-12 lg:grid-cols-2 lg:gap-y-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Fact({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="lg:max-w-[34rem]">
      <dt className="label">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

export function TextSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="title-2">{title}</h2>
      <div className="mt-3 max-w-[50ch]">{children}</div>
    </section>
  );
}

/** Text from the content files, where `backticks` mark code. */
export function RichText({ text }: { text: string }) {
  return text.split("`").map((part, i) =>
    i % 2 === 1 ? (
      <code key={i} className="font-mono text-[0.9em]">
        {part}
      </code>
    ) : (
      part
    ),
  );
}

export function TextList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-brand">
      {items.map((item) => (
        <li key={item} className="pl-1">
          <RichText text={item} />
        </li>
      ))}
    </ul>
  );
}

export function NextLink({
  href,
  label,
  name,
}: {
  href: string;
  label: string;
  name: string;
}) {
  return (
    <Link
      href={href}
      className="group mt-10 flex items-center justify-between gap-8 border-t border-border pt-4"
    >
      <span>
        <span className="label">{label}</span>
        <span className="title-2 block transition-colors group-hover:text-brand">
          {name}
        </span>
      </span>
      <ArrowRight
        aria-hidden="true"
        className="h-6 w-6 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-brand"
      />
    </Link>
  );
}
