import type { PlanningFinding } from "../types.ts";

export function cleanPlanningProperties(
  properties: unknown,
): Record<string, string | number | boolean | null> {
  if (!properties || typeof properties !== "object" || Array.isArray(properties)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(properties as Record<string, unknown>)
      .filter(([key]) => !/geom|shape|bbox/i.test(key))
      .slice(0, 30)
      .map(([key, value]) => [
        key,
        value == null
          ? null
          : typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
          ? value
          : JSON.stringify(value).slice(0, 300),
      ]),
  );
}

export function normalizeFeatureInfo(
  payload: unknown,
  layer: string,
  layerLabel: string,
): PlanningFinding[] {
  if (!payload || typeof payload !== "object") return [];
  const features = (payload as { features?: unknown }).features;
  if (!Array.isArray(features)) return [];
  return features.map((feature) => ({
    layer,
    layerLabel,
    values: cleanPlanningProperties(
      feature && typeof feature === "object"
        ? (feature as { properties?: unknown }).properties
        : null,
    ),
  }));
}
