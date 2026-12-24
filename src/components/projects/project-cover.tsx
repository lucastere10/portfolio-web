import Image from "next/image";
import { useTranslations } from "next-intl";
import type { PersonalProject } from "@/content/schemas";
import { cn } from "@/lib/utils";

const COVER = { width: 1600, height: 1000 };

/** Screenshot of the running product. */
export function ProjectCover({
  project,
  sizes,
  priority = false,
  decorative = false,
  className,
}: {
  project: Pick<PersonalProject, "name" | "cover">;
  sizes: string;
  priority?: boolean;
  /** The product name is already next to the image. */
  decorative?: boolean;
  className?: string;
}) {
  const t = useTranslations("projects");
  if (!project.cover) return null;

  return (
    <Image
      src={project.cover}
      alt={decorative ? "" : t("coverAlt", { name: project.name })}
      width={COVER.width}
      height={COVER.height}
      sizes={sizes}
      priority={priority}
      className={cn("h-auto w-full rounded-md border border-border", className)}
    />
  );
}
