import "@fontsource-variable/outfit";
import "leaflet/dist/leaflet.css";
import "./globals.css";

import type { Metadata } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Linde — Tus fincas del Catastro en un mapa",
    template: "%s",
  },
  description:
    "Importa los listados de inmuebles del Catastro, sitúa cada finca en el mapa con su contorno oficial y fíltralas por propietario. Todo en tu navegador.",
  applicationName: "Linde",
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: "Linde",
    title: "Linde — Tus fincas del Catastro en un mapa",
    description:
      "Importa los listados del Catastro y consulta cada parcela, sus medidas y su valor sobre el mapa.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
