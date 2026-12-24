"use client";

import { useEffect } from "react";
import { usePathname } from "@/i18n/navigation";

/** Share of the window a screen has to fill before its entrance starts. */
const START = 0.2;
/** Less than this and the screen is not in view yet. */
const EDGE = 0.01;
/** The scroll is over after this long without moving, in ms. */
const SETTLE = 200;
const THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20);

/** Some screen stopped halfway out, so its fade has to stay. */
const halfway = () => {
  const header = parseFloat(
    getComputedStyle(document.documentElement).scrollPaddingTop,
  );
  return [...document.querySelectorAll("[data-screen]")].some((screen) => {
    const { bottom } = screen.getBoundingClientRect();
    return bottom > header + 2 && bottom < window.innerHeight * 0.9;
  });
};

/**
 * Plays the entrance of each `[data-screen]` the first time it comes into view.
 * Until then the content is in its final state, so nothing depends on this to
 * be readable. The first screen of a page brings its own `data-enter`.
 */
export function ScreenMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let first = true;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const screen = entry.target as HTMLElement;
          const filled = entry.intersectionRect.height / window.innerHeight;
          /* The next screen touches the edge of the window by less than a
             pixel, and that counts as intersecting. */
          if (filled < EDGE) {
            delete screen.dataset.enter;
            continue;
          }
          if (first) {
            /* Already on screen, such as after a reload: leave it alone. */
            observer.unobserve(screen);
          } else if (filled >= START) {
            screen.dataset.enter = "play";
            observer.unobserve(screen);
          } else {
            screen.dataset.enter = "armed";
          }
        }
        first = false;
      },
      { threshold: THRESHOLDS },
    );
    document
      .querySelectorAll("[data-screen]:not([data-enter])")
      .forEach((screen) => observer.observe(screen));
    return () => observer.disconnect();
  }, [pathname]);

  /* Turns on the fade of the screen being left. */
  useEffect(() => {
    const root = document.documentElement;
    let timer: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      root.dataset.scrolling = "";
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!halfway()) delete root.dataset.scrolling;
      }, SETTLE);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
      delete root.dataset.scrolling;
    };
  }, []);

  return null;
}
