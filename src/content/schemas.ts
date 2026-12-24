import { z } from "zod";
import {
  diagramLocaleSchema,
  diagramMetaSchema,
  diagramSchema,
} from "./diagram";

/** Name on the home map, when the full one does not fit a station. */
const shortNameSchema = z.string().max(24).optional();

export const workDomainSchema = z.enum([
  "AI Agents",
  "Cloud Architecture",
  "Backend Engineering",
  "Payment Systems",
  "Data Engineering",
  "Computer Vision",
]);

export type Domain = z.infer<typeof workDomainSchema>;

export const metricSchema = z.object({
  label: z.coerce.string(),
  value: z.coerce.string(),
});

export const decisionSchema = z.object({
  title: z.string(),
  reasoning: z.string(),
});

/** Locale-agnostic work fields (meta.json). */
export const workMetaSchema = z.object({
  slug: z.string().min(1),
  domain: workDomainSchema,
  stack: z.array(z.string()).min(1),
  featured: z.boolean().optional(),
  order: z.number().int().nonnegative(),
  diagram: diagramMetaSchema.optional(),
});

/** Translatable frontmatter in pt-BR.mdx / en.mdx. */
export const workLocaleSchema = z.object({
  name: z.string(),
  shortName: shortNameSchema,
  tagline: z.string(),
  impact: z.string(),
  context: z.string(),
  challenges: z.array(z.string()),
  decisions: z.array(decisionSchema),
  tradeoffs: z.string(),
  implementation: z.string(),
  learnings: z.array(z.string()),
  metrics: z.array(metricSchema).optional(),
  diagram: diagramLocaleSchema.optional(),
});

/** Resolved work summary for list views. */
export const workSummarySchema = workMetaSchema.extend({
  name: z.string(),
  shortName: shortNameSchema,
  tagline: z.string(),
  impact: z.string(),
  diagram: diagramSchema.optional(),
});

/** Full case study after locale resolution. */
export const workDetailSchema = workSummarySchema.extend({
  context: z.string(),
  challenges: z.array(z.string()),
  decisions: z.array(decisionSchema),
  tradeoffs: z.string(),
  implementation: z.string(),
  learnings: z.array(z.string()),
  metrics: z.array(metricSchema).optional(),
});

export type WorkMeta = z.infer<typeof workMetaSchema>;
export type WorkLocale = z.infer<typeof workLocaleSchema>;
export type WorkSummary = z.infer<typeof workSummarySchema>;
export type WorkDetail = z.infer<typeof workDetailSchema>;

export const personalProjectStatusSchema = z.enum([
  "live",
  "in-progress",
  "archived",
]);

export const personalProjectLinksSchema = z.object({
  demo: z.string().optional(),
  github: z.string().optional(),
  repo: z.string().optional(),
});

/** Locale-agnostic fields (meta.json). */
export const personalProjectMetaSchema = z.object({
  slug: z.string().min(1),
  domain: z.string(),
  stack: z.array(z.string()).min(1),
  status: personalProjectStatusSchema,
  featured: z.boolean().optional(),
  order: z.number().int().nonnegative(),
  links: personalProjectLinksSchema,
  /** Screenshot of the running product, 1600 x 1000, under /public. */
  cover: z.string().startsWith("/").optional(),
  diagram: diagramMetaSchema.optional(),
});

/** Translatable frontmatter in pt-BR.mdx / en.mdx. */
export const personalProjectLocaleSchema = z.object({
  name: z.string(),
  shortName: shortNameSchema,
  /** What kind of product this is, in the visitor's language. */
  category: z.string(),
  tagline: z.string(),
  overview: z.string(),
  highlights: z.array(z.string()),
  features: z.array(z.string()),
  technicalNotes: z.string(),
  metrics: z.array(metricSchema).optional(),
  learnings: z.array(z.string()).optional(),
  diagram: diagramLocaleSchema.optional(),
});

/** Resolved personal project after locale merge. */
export const personalProjectSchema = z.object({
  slug: z.string().min(1),
  name: z.string(),
  shortName: shortNameSchema,
  domain: z.string(),
  category: z.string(),
  tagline: z.string(),
  stack: z.array(z.string()).min(1),
  status: personalProjectStatusSchema,
  featured: z.boolean().optional(),
  order: z.number().int().nonnegative(),
  links: personalProjectLinksSchema,
  cover: z.string().optional(),
  diagram: diagramSchema.optional(),
  overview: z.string(),
  highlights: z.array(z.string()),
  features: z.array(z.string()),
  technicalNotes: z.string(),
  metrics: z.array(metricSchema).optional(),
  learnings: z.array(z.string()).optional(),
});

export type PersonalProjectMeta = z.infer<typeof personalProjectMetaSchema>;
export type PersonalProjectLocale = z.infer<typeof personalProjectLocaleSchema>;
export type PersonalProject = z.infer<typeof personalProjectSchema>;
export type PersonalProjectStatus = z.infer<typeof personalProjectStatusSchema>;

export const labDomainSchema = z.enum([
  "CI/CD",
  "AI Agents & Automation",
  "Cloud Architecture / GCP",
  "MLOps & Data Pipelines",
]);

export type LabDomain = z.infer<typeof labDomainSchema>;

/** Locale-agnostic fields (meta.json). */
export const labMetaSchema = z.object({
  slug: z.string().min(1),
  domain: labDomainSchema,
  tags: z.array(z.string()),
  order: z.number().int().nonnegative(),
  demoKey: z.string().min(1),
});

/** Translatable frontmatter in pt-BR.mdx / en.mdx. */
export const labLocaleSchema = z.object({
  title: z.string(),
  shortName: shortNameSchema,
  summary: z.string(),
  interactionPrompt: z.string(),
  narrative: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  demonstrates: z.array(z.string()),
});

/** Resolved lab after locale merge. */
export const labDefinitionSchema = z.object({
  slug: z.string().min(1),
  title: z.string(),
  shortName: shortNameSchema,
  domain: labDomainSchema,
  summary: z.string(),
  interactionPrompt: z.string(),
  narrative: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  demonstrates: z.array(z.string()),
  tags: z.array(z.string()),
  order: z.number().int().nonnegative(),
  demoKey: z.string().min(1),
});

export type LabMeta = z.infer<typeof labMetaSchema>;
export type LabLocale = z.infer<typeof labLocaleSchema>;
export type LabDefinition = z.infer<typeof labDefinitionSchema>;

const homeSectionSchema = z.object({ title: z.string(), body: z.string() });

export const homePageSchema = z.object({
  /** Who this is, above the headline. */
  role: z.string(),
  /** One sentence per line. */
  headline: z.array(z.string()).min(1),
  /** Names of the lines on the map, by line id. They are also the specialties
      listed in the opening. */
  lines: z.record(z.string(), z.string()),
  cases: homeSectionSchema,
  agent: z.object({
    /** Label of the question field. */
    label: z.string(),
    /** Real questions the agent can answer from its knowledge base. */
    questions: z.array(z.string()).length(3),
  }),
  products: homeSectionSchema,
  labs: homeSectionSchema.extend({
    featuredSlugs: z.array(z.string().min(1)).length(3),
  }),
  about: homeSectionSchema,
  contact: homeSectionSchema,
});

export type HomePage = z.infer<typeof homePageSchema>;

export const aboutFocusAreaSchema = z.object({
  title: z.string(),
  detail: z.string(),
});

export const aboutPageSchema = z.object({
  title: z.string(),
  headline: z.string(),
  intro: z.array(z.string()).min(1),
  focusAreas: z.array(aboutFocusAreaSchema).min(1),
  metaDescription: z.string().optional(),
});

export type AboutPage = z.infer<typeof aboutPageSchema>;

export const contactPageSchema = z.object({
  title: z.string(),
  headline: z.string(),
  intro: z.string(),
  directReachLabel: z.string(),
  email: z.string(),
  metaDescription: z.string().optional(),
});

export type ContactPage = z.infer<typeof contactPageSchema>;
