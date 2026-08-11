import { NextRequest, NextResponse } from "next/server";

import { parseParcelGml } from "@/lib/catastro/parcel";
import { rateLimit } from "@/lib/rateLimit";

const CATASTRO_WFS_URL =
  "https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx";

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
    service: "wfs",
    version: "2",
    request: "getfeature",
    STOREDQUERIE_ID: "GetParcel",
    refcat: parcelReference,
    srsname: "EPSG::25830",
  });

  try {
    const response = await fetch(`${CATASTRO_WFS_URL}?${params}`, {
      signal: AbortSignal.timeout(15_000),
      next: { revalidate: 86_400 },
      headers: { Accept: "application/gml+xml, application/xml, text/xml" },
    });

    if (!response.ok) {
      throw new Error(`Catastro respondió con HTTP ${response.status}.`);
    }

    return NextResponse.json(parseParcelGml(await response.text()), {
      headers: {
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo descargar el contorno catastral.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
