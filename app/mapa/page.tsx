import type { Metadata } from "next";

import { PropertyApp } from "@/components/PropertyApp";

export const metadata: Metadata = {
  title: "Mapa — Linde",
  description:
    "Importa tus listados del Catastro y consulta cada finca sobre el mapa.",
};

export default function MapaPage() {
  return <PropertyApp />;
}
