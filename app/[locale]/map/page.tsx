import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PropertyApp } from "@/components/PropertyApp";
import type { Locale } from "@/i18n/routing";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("mapTitle"),
    description: t("mapDescription"),
    alternates: {
      languages: {
        es: "/map",
        en: "/en/map",
        "x-default": "/map",
      },
    },
  };
}

export default async function MapPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PropertyApp />;
}
