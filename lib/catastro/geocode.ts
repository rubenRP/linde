import type { Property } from "@/lib/types";
import { extractAdministrativeArea } from "./location";

type GeocodeResult = {
  referenciaCatastral: string;
  lat?: number;
  lng?: number;
  address?: string;
  error?: string;
};

export type GeocodeProgress = {
  completed: number;
  total: number;
  reference: string;
};

const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function resolveReference(
  referenciaCatastral: string,
  signal?: AbortSignal,
): Promise<GeocodeResult> {
  try {
    const response = await fetch(
      `/api/catastro/coords?rc=${encodeURIComponent(referenciaCatastral)}`,
      { signal },
    );
    const body = (await response.json()) as {
      lat?: number;
      lng?: number;
      address?: string;
      error?: string;
    };

    if (!response.ok || body.lat == null || body.lng == null) {
      return {
        referenciaCatastral,
        error: body.error ?? "No se encontraron coordenadas.",
      };
    }

    return {
      referenciaCatastral,
      lat: body.lat,
      lng: body.lng,
      address: body.address,
    };
  } catch (error) {
    if (signal?.aborted) throw error;
    return {
      referenciaCatastral,
      error:
        error instanceof Error ? error.message : "Error consultando Catastro.",
    };
  }
}

export async function geocodeMissingProperties(
  properties: Property[],
  options: {
    onProgress?: (progress: GeocodeProgress) => void;
    signal?: AbortSignal;
  } = {},
): Promise<Property[]> {
  const unresolvedReferences = [
    ...new Set(
      properties
        .filter((property) => property.lat == null || property.lng == null)
        .map((property) => property.referenciaCatastral),
    ),
  ];
  const results = new Map<string, GeocodeResult>();

  for (const [index, reference] of unresolvedReferences.entries()) {
    if (options.signal?.aborted) break;
    const result = await resolveReference(reference, options.signal);
    results.set(reference, result);
    options.onProgress?.({
      completed: index + 1,
      total: unresolvedReferences.length,
      reference,
    });
    if (index < unresolvedReferences.length - 1) await wait(180);
  }

  return properties.map((property) => {
    const result = results.get(property.referenciaCatastral);
    if (!result) return property;
    const area = extractAdministrativeArea(result.address ?? property.direccion);
    return {
      ...property,
      lat: result.lat ?? null,
      lng: result.lng ?? null,
      municipio: area.municipio ?? property.municipio,
      provincia: area.provincia ?? property.provincia,
      locationError: result.error,
    };
  });
}
