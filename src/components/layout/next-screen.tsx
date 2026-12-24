"use client";

import type { MouseEvent } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * Goes to the next part of the page, with the smooth scrolling of the browser.
 * Must be a direct child of a `.screen`, which makes room for it.
 */
export function NextScreen({
  to,
  label,
  className,
}: {
  /** Id of the next `.screen`. */
  to: string;
  label: string;
  className?: string;
}) {
  const t = useTranslations("screen");

  /* The address stays the same: a hash would add an entry to the history, and
     the back button would return to the wrong part of the page. */
  const go = (event: MouseEvent) => {
    const next = document.getElementById(to);
    if (!next || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    next.scrollIntoView();
    /* The next Tab continues from there. */
    next.tabIndex = -1;
    next.focus({ preventScroll: true });
  };

  return (
    <a href={`#${to}`} onClick={go} className={cn("next-screen", className)}>
      <span>
        <span className="sr-only">{t("next")}: </span>
        {label}
      </span>
      <ChevronDown aria-hidden="true" className="h-6 w-6" />
    </a>
  );
}
