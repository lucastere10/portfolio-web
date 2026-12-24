import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { Link } from "@/i18n/navigation";

export default async function NotFoundPage() {
  const t = await getTranslations("notFound");

  return (
    <div className="page">
      <PageHeader title={t("title")} intro={t("body")}>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-primary">
            {t("home")}
          </Link>
          <Link href="/work" className="btn btn-secondary">
            {t("cases")}
          </Link>
        </div>
      </PageHeader>
    </div>
  );
}
