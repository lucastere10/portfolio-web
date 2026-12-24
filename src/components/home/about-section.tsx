import Image from "next/image";
import { getTranslations } from "next-intl/server";
import portrait from "../../../public/images/lucas-caldas-picture.jpg";
import { NextScreen } from "@/components/layout/next-screen";
import type { HomePage } from "@/content/schemas";
import { Link } from "@/i18n/navigation";

export async function AboutSection({
  about,
  next,
}: {
  about: HomePage["about"];
  next: string;
}) {
  const t = await getTranslations("home");

  return (
    <section id="about" data-screen className="screen page">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <Image
          src={portrait}
          alt={t("portraitAlt")}
          sizes="(min-width: 1024px) 26rem, (min-width: 640px) 20rem, 100vw"
          placeholder="blur"
          className="m-wipe-down aspect-[4/5] w-full max-w-[24rem] rounded-md object-cover lg:col-span-4"
        />
        <div className="m-each lg:col-span-7 lg:col-start-6 xl:col-span-8 xl:col-start-5">
          <h2 className="title-1">{about.title}</h2>
          <p className="lead mt-6 max-w-[52ch] text-muted-foreground">
            {about.body}
          </p>
          <Link href="/about" className="link mt-6 inline-block">
            {t("moreAbout")}
          </Link>
        </div>
      </div>
      <NextScreen to="contact" label={next} className="hidden lg:flex" />
    </section>
  );
}
