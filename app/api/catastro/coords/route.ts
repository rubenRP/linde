import { NextRequest, NextResponse } from "next/server";

import {
  parseCatastroCoordinatesXml,
  toWgs84,
} from "@/lib/catastro/coordinates";
import { fetchCatastro } from "@/lib/catastro/fetch";
import { rateLimit } from "@/lib/rateLimit";

const CATASTRO_COORDINATES_URL =
  "https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCoordenadas.asmx/Consulta_CPMRC";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const limited = rateLimit(request);
  if (limited) return limited;

  const requestedReference = request.nextUrl.searchParams
    .get("rc")
    ?.trim()
    .toUpperCase();

  if (
    !requestedReference ||
    !/^[A-Z0-9]{14,20}$/.test(requestedReference)
  ) {
    return NextResponse.json(
      { error: "La referencia catastral debe tener entre 14 y 20 caracteres." },
      { status: 400 },
    );
  }

  const parcelReference = requestedReference.slice(0, 14);
  const params = new URLSearchParams({
    Provincia: "",
    Municipio: "",
    SRS: "EPSG:4326",
    RC: parcelReference,
  });

  try {
    const response = await fetchCatastro(
      `${CATASTRO_COORDINATES_URL}?${params}`,
      {
        cache: "no-store",
        timeoutMs: 12_000,
        headers: { Accept: "application/xml, text/xml" },
      },
    );

    if (!response.ok) {
      throw new Error(`Catastro respondió con HTTP ${response.status}.`);
    }

    const raw = parseCatastroCoordinatesXml(await response.text());
    return NextResponse.json({
      ...toWgs84(raw),
      referenciaCatastral: parcelReference,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo consultar el servicio de Catastro.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
