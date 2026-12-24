import "server-only";

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { getAllLabs } from "@/content/labs";
import { readRouteMap } from "@/content/lines";
import { DEFAULT_CONTENT_LOCALE, type Locale } from "@/content/locales";
import { getAllProjects } from "@/content/projects";
import {
  collectRouteMapIssues,
  type RouteLine,
  type RouteStop,
} from "@/content/route-map";
import {
  aboutPageSchema,
  contactPageSchema,
  homePageSchema,
  type AboutPage,
  type ContactPage,
  type HomePage,
} from "@/content/schemas";
import { getAllWork } from "@/content/work";

export type { AboutPage, ContactPage, HomePage };

const PAGES_CONTENT_DIR = path.join(process.cwd(), "content", "pages");

function readPageFrontmatter(page: string, locale: Locale): unknown {
  const mdxPath = path.join(PAGES_CONTENT_DIR, page, `${locale}.mdx`);
  if (!fs.existsSync(mdxPath)) {
    throw new Error(`Missing ${locale}.mdx for page: ${page}`);
  }
  const raw = fs.readFileSync(mdxPath, "utf8");
  const { data } = matter(raw);
  return data;
}

export function getHomePage(locale: Locale = DEFAULT_CONTENT_LOCALE): HomePage {
  return homePageSchema.parse(readPageFrontmatter("home", locale));
}

/** The home map, with every station resolved to the page behind it. */
export function getRouteMap(locale: Locale = DEFAULT_CONTENT_LOCALE): {
  start: string;
  lines: RouteLine[];
} {
  const map = readRouteMap();
  const names = getHomePage(locale).lines;

  type Page = Omit<RouteStop, "line">;
  const pages = new Map<string, Page>();
  const add = (page: Page) => pages.set(page.key, page);
  for (const { slug, name, shortName, tagline } of getAllWork(locale)) {
    add({
      key: `work/${slug}`,
      label: shortName ?? name,
      name,
      summary: tagline,
      minor: false,
    });
  }
  for (const { slug, name, shortName, tagline } of getAllProjects(locale)) {
    add({
      key: `projects/${slug}`,
      label: shortName ?? name,
      name,
      summary: tagline,
      minor: false,
    });
  }
  for (const { slug, title, shortName, summary } of getAllLabs(locale)) {
    add({
      key: `labs/${slug}`,
      label: shortName ?? title,
      name: title,
      summary,
      minor: true,
    });
  }

  const issues = collectRouteMapIssues(map, [...pages.keys()], names);
  if (issues.length > 0) {
    throw new Error(`Invalid home map: ${issues.join("; ")}`);
  }

  return {
    start: map.start,
    lines: map.lines.map((line) => ({
      id: line.id,
      name: names[line.id],
      stops: line.stops.flatMap((key) => {
        const page = pages.get(key);
        return page ? [{ ...page, line: line.id }] : [];
      }),
    })),
  };
}

export function getAboutPage(
  locale: Locale = DEFAULT_CONTENT_LOCALE,
): AboutPage {
  return aboutPageSchema.parse(readPageFrontmatter("about", locale));
}

export function getContactPage(
  locale: Locale = DEFAULT_CONTENT_LOCALE,
): ContactPage {
  return contactPageSchema.parse(readPageFrontmatter("contact", locale));
}
