import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { NextScreen } from "@/components/layout/next-screen";
import { ProjectCover } from "@/components/projects/project-cover";
import { timeFor, when } from "@/lib/motion";
import type { HomePage, PersonalProject } from "@/content/schemas";
import { Link } from "@/i18n/navigation";
import { SectionHeading } from "./section-heading";

/** How long the line takes to cross the screen, in seconds. */
const CROSSING = 1.2;

/** The personal projects as stops of one line that crosses the whole screen. */
export async function ProductsSection({
  content,
  products,
  next,
}: {
  content: HomePage["products"];
  products: PersonalProject[];
  next: string;
}) {
  const t = await getTranslations("home");

  return (
    <section
      id="products"
      data-screen
      data-line="products"
      className="screen overflow-x-clip"
    >
      <div className="page">
        <SectionHeading
          title={content.title}
          body={content.body}
          action={
            <Link href="/projects" className="link">
              {t("allProjects")}
            </Link>
          }
        />
        <div className="relative mt-8 xl:mt-6">
          <span
            aria-hidden="true"
            style={when(0, CROSSING)}
            className="m-grow-x absolute left-1/2 top-[0.65625rem] hidden h-[0.3125rem] w-screen -translate-x-1/2 bg-line xl:block"
          />
          <ul className="relative grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-8 xl:grid-cols-6 xl:gap-x-7">
            {products.map((product, i) => (
              <li
                key={product.slug}
                /* When the line gets to this stop. */
                style={when(
                  CROSSING * timeFor(0.05 + (0.9 * i) / products.length),
                )}
                className="group flex flex-col"
              >
                <span
                  aria-hidden="true"
                  className="station m-arrive mb-5 hidden h-[1.625rem] w-[1.625rem] group-hover:border-route group-hover:bg-route xl:block"
                />
                <Link
                  href={`/projects/${product.slug}`}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="m-wipe-down"
                >
                  <ProjectCover
                    project={product}
                    decorative
                    sizes="(min-width: 1280px) 15vw, (min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                  />
                </Link>
                <h3 className="title-3 m-rise mt-4">{product.name}</h3>
                <p className="label m-rise">{product.category}</p>
                <p className="m-rise mt-1.5 max-w-[44ch] text-muted-foreground">
                  {product.tagline}
                </p>
                <p className="m-rise mt-3 flex flex-wrap gap-x-6 gap-y-2 xl:mt-auto xl:flex-col xl:items-start xl:pt-4">
                  {product.links.demo ? (
                    <a
                      href={product.links.demo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link inline-flex items-center gap-1"
                    >
                      {t("visitProduct")}
                      <span className="sr-only">: {product.name}</span>
                      <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                    </a>
                  ) : null}
                  <Link href={`/projects/${product.slug}`} className="link">
                    {t("productDetails")}
                    <span className="sr-only">: {product.name}</span>
                  </Link>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <NextScreen to="labs" label={next} className="hidden lg:flex" />
    </section>
  );
}
