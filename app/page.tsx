import Link from "next/link";
import {
  ArrowRight,
  Code2,
  FileSpreadsheet,
  Layers,
  MapPinned,
  Ruler,
  ShieldCheck,
  Trees,
  Users,
} from "lucide-react";

const STEPS = [
  {
    icon: FileSpreadsheet,
    title: "Descarga tu listado",
    body: "En la Sede Electrónica del Catastro, pide el listado de inmuebles de un NIF y guarda el Excel que te devuelve.",
  },
  {
    icon: Users,
    title: "Impórtalo con un nombre",
    body: "Cada archivo se etiqueta con su dueño —abuela, madre, tú— para poder separarlos después con un clic.",
  },
  {
    icon: MapPinned,
    title: "Mira dónde está todo",
    body: "Linde localiza cada referencia catastral y dibuja las fincas sobre el mapa, con sus datos al lado.",
  },
];

const FEATURES = [
  {
    icon: Layers,
    title: "Parcelas reales, no chinchetas",
    body: "El contorno oficial de cada finca, descargado del servicio INSPIRE del Catastro y superpuesto sobre el mapa.",
  },
  {
    icon: Ruler,
    title: "Medidas a la vista",
    body: "Superficie oficial, perímetro y la longitud de cada lado de la parcela, calculados sobre la geometría catastral.",
  },
  {
    icon: Users,
    title: "Filtros por propietario",
    body: "Enciende y apaga dueños para ver de un vistazo qué es de quién, con un color por persona.",
  },
  {
    icon: Trees,
    title: "Urbano y rústico",
    body: "Funciona igual con pisos y solares que con parcelas de polígono, incluidas las que no tienen dirección postal.",
  },
];

export default function LandingPage() {
  return (
    <main className="landing">
      <header className="landing-nav">
        <span className="landing-brand">
          <span className="brand-mark">L</span>
          Linde
        </span>
        <nav>
          <a
            href="https://www.sedecatastro.gob.es/"
            rel="noreferrer noopener"
            target="_blank"
          >
            Sede del Catastro
          </a>
          <Link className="nav-cta" href="/mapa">
            Abrir la app
          </Link>
        </nav>
      </header>

      <section className="hero">
        <div className="hero__copy">
          <p className="hero__eyebrow">Catastro español · Mapa privado</p>
          <h1>
            Las fincas de tu familia,
            <em> por fin en un mapa</em>
          </h1>
          <p className="hero__lead">
            Linde convierte los listados del Catastro en un archivo visual:
            importa el Excel de cada propietario y ve dónde está cada parcela,
            cuánto mide y qué valor tiene.
          </p>
          <div className="hero__actions">
            <Link className="primary-button" href="/mapa">
              Empezar con mi Excel
              <ArrowRight aria-hidden size={18} />
            </Link>
            <span className="hero__note">
              Sin cuenta. Sin subir nada a ningún servidor.
            </span>
          </div>
        </div>

        <aside className="hero__card" aria-hidden>
          <div className="hero__card-top">
            <span>
              <i />
              Abuela · rústico
            </span>
          </div>
          <strong className="hero__card-title">Agrario</strong>
          <p>Polígono 31 Parcela 424</p>
          <div className="hero__card-metrics">
            <div>
              <span>Área oficial</span>
              <strong>7.175 m²</strong>
            </div>
            <div>
              <span>Perímetro</span>
              <strong>412,6 m</strong>
            </div>
          </div>
          <div className="hero__card-rows">
            <div>
              <span>Derecho</span>
              <strong>50 %</strong>
            </div>
            <div>
              <span>Valor catastral</span>
              <strong>479,00 €</strong>
            </div>
          </div>
        </aside>
      </section>

      <section className="section steps" id="como-funciona">
        <h2 className="section-title">Tres pasos y ya está</h2>
        <ol>
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span className="step-index">{index + 1}</span>
              <step.icon aria-hidden size={22} />
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section features">
        <h2 className="section-title">Qué vas a ver</h2>
        <div className="features__grid">
          {FEATURES.map((feature) => (
            <article key={feature.title}>
              <feature.icon aria-hidden size={20} />
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="privacy">
        <ShieldCheck aria-hidden size={30} />
        <h2>Tus datos no salen de tu navegador</h2>
        <p>
          Los Excel se leen en tu propio equipo y las fincas se guardan en el
          almacenamiento local del navegador. Linde no tiene base de datos ni
          cuentas de usuario: lo único que viaja a la red son las referencias
          catastrales que se consultan contra los servicios públicos del
          Catastro para situar cada parcela.
        </p>
      </section>

      <section className="closing">
        <h2>Abre el mapa y prueba con un listado</h2>
        <Link className="primary-button" href="/mapa">
          Ir al mapa
          <ArrowRight aria-hidden size={18} />
        </Link>
      </section>

      <footer className="landing-footer">
        <span>
          Cartografía © OpenStreetMap · Datos catastrales © Dirección General
          del Catastro
        </span>
        <a
          href="https://github.com/"
          rel="noreferrer noopener"
          target="_blank"
        >
          <Code2 aria-hidden size={15} />
          Código fuente
        </a>
      </footer>
    </main>
  );
}
