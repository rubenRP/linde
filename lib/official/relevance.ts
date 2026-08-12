import {
  extractLocalPropertySignals,
  normalizePlaceName,
} from "../catastro/location.ts";
import type { OfficialEvent, Property } from "../types.ts";

const DIRECT_AFFECT_TERMS = [
  "expropiacion",
  "justiprecio",
  "actas previas",
  "ocupacion temporal",
  "fincas afectadas",
  "deslinde",
  "finca registral",
  "enajenacion",
  "subasta publica",
  "adquisicion de terrenos",
] as const;

const GENERIC_PLANNING_TERMS = [
  "plan general",
  "pgou",
  "normas urbanisticas",
  "modificacion puntual",
  "estudio de detalle",
  "plan parcial",
  "plan especial",
  "proyecto de urbanizacion",
  "ordenacion del territorio",
  "evaluacion ambiental",
  "impacto ambiental",
  "suelo urbanizable",
  "aprobacion definitiva",
  "aprobacion inicial",
  "aprobacion provisional",
] as const;

export type PropertySignals = ReturnType<typeof extractLocalPropertySignals> & {
  municipio?: string;
};

export function signalsForProperty(property: Property): PropertySignals {
  return {
    ...extractLocalPropertySignals(property.direccion),
    municipio: property.municipio,
  };
}

function evidenceLabel(kind: string, value: string): string {
  return `${kind}: ${value}`;
}

function textMentions(normalized: string, needle: string): boolean {
  const token = normalizePlaceName(needle);
  return token.length >= 2 && normalized.includes(token);
}

/**
 * Re-score official events against local property signals. Strong evidence
 * upgrades matchLevel to "parcela"; municipal-only planning stays "municipio".
 */
export function scoreOfficialEvents(
  events: OfficialEvent[],
  properties: Property[],
): OfficialEvent[] {
  const signals = properties.map(signalsForProperty);

  return events
    .map((event) => {
      const haystack = normalizePlaceName(
        `${event.title} ${event.snippet ?? ""}`,
      );
      const evidence: string[] = [];
      let score = 0;

      if (event.category === "expropiacion") {
        score += 40;
        evidence.push("expropiación / ocupación");
      }

      for (const term of DIRECT_AFFECT_TERMS) {
        if (haystack.includes(term)) {
          score += 25;
          evidence.push(term);
          break;
        }
      }

      for (const signal of signals) {
        if (
          signal.poligono &&
          signal.parcela &&
          haystack.includes(`poligono ${signal.poligono}`) &&
          haystack.includes(`parcela ${signal.parcela}`)
        ) {
          score += 50;
          evidence.push(
            evidenceLabel(
              "Polígono/parcela",
              `${signal.poligono}/${signal.parcela}`,
            ),
          );
        } else if (
          signal.poligono &&
          (haystack.includes(`poligono ${signal.poligono}`) ||
            haystack.includes(`poligono n ${signal.poligono}`) ||
            haystack.includes(`poligono nº ${signal.poligono}`))
        ) {
          score += 30;
          evidence.push(evidenceLabel("Polígono", signal.poligono));
        }

        if (signal.paraje && textMentions(haystack, signal.paraje)) {
          score += 35;
          evidence.push(evidenceLabel("Paraje", signal.paraje));
        }

        if (signal.via && textMentions(haystack, signal.via)) {
          score += 30;
          evidence.push(evidenceLabel("Vía", signal.via));
        }
      }

      const hasStrongEvidence = score >= 25;
      const isGenericPlanning =
        event.category === "planeamiento" &&
        GENERIC_PLANNING_TERMS.some((term) => haystack.includes(term)) &&
        !hasStrongEvidence;

      if (isGenericPlanning) {
        score = Math.max(score, 5);
      } else if (!hasStrongEvidence && event.matchedMunicipalities.length > 0) {
        score = Math.max(score, 8);
      }

      const uniqueEvidence = [...new Set(evidence)];
      return {
        ...event,
        matchLevel: hasStrongEvidence ? ("parcela" as const) : event.matchLevel,
        relevanceScore: score,
        matchedEvidence: uniqueEvidence,
      };
    })
    .sort(
      (a, b) =>
        (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0) ||
        b.date.localeCompare(a.date),
    );
}

export function isParcelRelevant(event: OfficialEvent): boolean {
  return (
    event.matchLevel === "parcela" ||
    (event.relevanceScore != null && event.relevanceScore >= 25)
  );
}