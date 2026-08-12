import {
  ArrowRight,
  Bell,
  Code2,
  FileSpreadsheet,
  Landmark,
  Layers,
  MapPinned,
  Ruler,
  ShieldCheck,
  Trees,
  Users,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

type Props = { params: Promise<{ locale: Locale }> };

export default async function LandingPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("landing");

  const steps = [
    { icon: FileSpreadsheet, key: "download" },
    { icon: Users, key: "import" },
    { icon: MapPinned, key: "map" },
  ] as const;
  const features = [
    { icon: Layers, key: "parcels" },
    { icon: Ruler, key: "measures" },
    { icon: Users, key: "owners" },
    { icon: Trees, key: "types" },
  ] as const;
  const environment = [
    { icon: Bell, key: "notices" },
    { icon: Landmark, key: "planning" },
  ] as const;

  return (
    <main className="landing">
      <header className="landing-nav">
        <span className="landing-brand">
          <Logo className="brand-mark" />
          Linde
        </span>
        <nav>
          <a
            href="https://www.sedecatastro.gob.es/"
            rel="noreferrer noopener"
            target="_blank"
          >
            {t("cadastreSite")}
          </a>
          <LanguageSwitcher />
          <Link className="nav-cta" href="/map">
            {t("openApp")}
          </Link>
        </nav>
      </header>

      <section className="hero">
        <div className="hero__copy">
          <p className="hero__eyebrow">{t("eyebrow")}</p>
          <h1>
            {t("headline")}
            <em>{t("headlineAccent")}</em>
          </h1>
          <p className="hero__lead">{t("lead")}</p>
          <div className="hero__actions">
            <Link className="primary-button" href="/map">
              {t("start")}
              <ArrowRight aria-hidden size={18} />
            </Link>
            <span className="hero__note">{t("note")}</span>
          </div>
        </div>

        <aside className="hero__card" aria-hidden>
          <div className="hero__card-top">
            <span>
              <i />
              {t("sampleOwner")}
            </span>
          </div>
          <strong className="hero__card-title">{t("sampleUse")}</strong>
          <p>{t("sampleAddress")}</p>
          <div className="hero__card-metrics">
            <div>
              <span>{t("officialArea")}</span>
              <strong>7.175 m²</strong>
            </div>
            <div>
              <span>{t("perimeter")}</span>
              <strong>412,6 m</strong>
            </div>
          </div>
          <div className="hero__card-rows">
            <div>
              <span>{t("ownership")}</span>
              <strong>50 %</strong>
            </div>
            <div>
              <span>{t("cadastreValue")}</span>
              <strong>479,00 €</strong>
            </div>
          </div>
        </aside>
      </section>

      <section className="section steps" id="how-it-works">
        <h2 className="section-title">{t("stepsTitle")}</h2>
        <ol>
          {steps.map((step, index) => (
            <li key={step.key}>
              <span className="step-index">{index + 1}</span>
              <step.icon aria-hidden size={22} />
              <h3>{t(`steps.${step.key}.title`)}</h3>
              <p>{t(`steps.${step.key}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section features">
        <h2 className="section-title">{t("featuresTitle")}</h2>
        <div className="features__grid">
          {features.map((feature) => (
            <article key={feature.key}>
              <feature.icon aria-hidden size={20} />
              <h3>{t(`features.${feature.key}.title`)}</h3>
              <p>{t(`features.${feature.key}.body`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section environment">
        <h2 className="section-title">{t("environmentTitle")}</h2>
        <p className="environment__lead">{t("environmentLead")}</p>
        <div className="environment__grid">
          {environment.map((item) => (
            <article key={item.key}>
              <item.icon aria-hidden size={20} />
              <h3>{t(`environment.${item.key}.title`)}</h3>
              <p>{t(`environment.${item.key}.body`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="privacy">
        <ShieldCheck aria-hidden size={30} />
        <h2>{t("privacyTitle")}</h2>
        <p>{t("privacyBody")}</p>
      </section>

      <section className="closing">
        <h2>{t("closingTitle")}</h2>
        <Link className="primary-button" href="/map">
          {t("goToMap")}
          <ArrowRight aria-hidden size={18} />
        </Link>
      </section>

      <footer className="landing-footer">
        <span>{t("credits")}</span>
        <a
          href="https://github.com/"
          rel="noreferrer noopener"
          target="_blank"
        >
          <Code2 aria-hidden size={15} />
          {t("sourceCode")}
        </a>
      </footer>
    </main>
  );
}
