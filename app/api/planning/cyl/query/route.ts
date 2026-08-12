import { NextRequest, NextResponse } from "next/server";

import { PLANNING_PROVIDERS } from "@/lib/planning/links";
import { normalizeFeatureInfo } from "@/lib/planning/cyl";
import { rateLimit } from "@/lib/rateLimit";
import type { PlanningAssessment, PlanningFinding } from "@/lib/types";

const provider = PLANNING_PROVIDERS.find(
  (item) => item.id === "castilla-y-leon",
)!;
const allowedLayers = new Map(
  provider.layers?.map((layer) => [layer.id, layer.label]),
);

export const dynamic = "force-dynamic";

function validPoint(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((coordinate) => typeof coordinate === "number") &&
    value[0] >= -10 &&
    value[0] <= 5 &&
    value[1] >= 35 &&
    value[1] <= 44
  );
}

async function queryPoint(
  point: [number, number],
  layer: string,
): Promise<PlanningFinding[]> {
  const [lng, lat] = point;
  const delta = 0.0005;
  const params = new URLSearchParams({
    service: "WMS",
    version: "1.1.1",
    request: "GetFeatureInfo",
    layers: layer,
    query_layers: layer,
    styles: "",
    srs: "EPSG:4326",
    bbox: `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`,
    width: "101",
    height: "101",
    x: "50",
    y: "50",
    feature_count: "5",
    info_format: "application/json",
  });
  const response = await fetch(`${provider.serviceUrl}?${params}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    throw new Error(`IDECyL respondió con HTTP ${response.status}.`);
  }
  const text = await response.text();
  if (text.length > 1_000_000) throw new Error("Respuesta IDECyL demasiado grande.");
  return normalizeFeatureInfo(
    JSON.parse(text) as unknown,
    layer,
    allowedLayers.get(layer) ?? layer,
  );
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request);
  if (limited) return limited;
  let body: { points?: unknown; layers?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "El cuerpo debe ser JSON válido." }, { status: 400 });
  }
  if (
    !Array.isArray(body.points) ||
    body.points.length === 0 ||
    body.points.length > 5 ||
    !body.points.every(validPoint)
  ) {
    return NextResponse.json(
      { error: "Indica entre 1 y 5 coordenadas válidas." },
      { status: 400 },
    );
  }
  if (
    !Array.isArray(body.layers) ||
    body.layers.length === 0 ||
    body.layers.length > allowedLayers.size ||
    !body.layers.every(
      (layer) => typeof layer === "string" && allowedLayers.has(layer),
    )
  ) {
    return NextResponse.json({ error: "Capas de planeamiento no válidas." }, { status: 400 });
  }

  try {
    const findings = (
      await Promise.all(
        (body.points as [number, number][]).flatMap((point) =>
          (body.layers as string[]).map((layer) => queryPoint(point, layer)),
        ),
      )
    ).flat();
    const unique = [
      ...new Map(
        findings.map((finding) => [
          `${finding.layer}:${JSON.stringify(finding.values)}`,
          finding,
        ]),
      ).values(),
    ];
    const assessment: PlanningAssessment = {
      provider: "castilla-y-leon",
      sourceLabel: provider.label,
      sourceUrl: provider.viewerUrl,
      approximate: true,
      sampledPoints: body.points.length,
      findings: unique,
      fetchedAt: new Date().toISOString(),
    };
    return NextResponse.json(assessment);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo consultar el planeamiento.",
      },
      { status: 502 },
    );
  }
}
