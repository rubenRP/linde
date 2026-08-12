export type AdministrativeArea = {
  municipio?: string;
  provincia?: string;
};

export type LocalPropertySignals = {
  poligono?: string;
  parcela?: string;
  paraje?: string;
  via?: string;
};

const ROAD_PREFIX =
  /^(?:CL|CALLE|AV|AVDA|AVENIDA|PZ|PLAZA|PS|PASEO|CTRA|CARRETERA|CM|CAMINO|TR|TRAVESIA|LG|LUGAR|POLIGONO)\b/i;

const ROAD_LABEL =
  /^(?:CL|CALLE|AV|AVDA|AVENIDA|PZ|PLAZA|PS|PASEO|CTRA|CARRETERA|CM|CAMINO|TR|TRAVESIA)\b/i;

export function normalizePlaceName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("es");
}

function displayPlaceName(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es")
    .replace(/(^|[\s-])\p{L}/gu, (letter) => letter.toLocaleUpperCase("es"));
}

/**
 * Catastro's `ldt` generally ends in `MUNICIPIO (PROVINCIA)`. Prefer an
 * explicit postcode and otherwise use the suffix after the final street or
 * parcel number. Ambiguous addresses deliberately return no municipality.
 */
export function extractAdministrativeArea(
  address?: string,
): AdministrativeArea {
  if (!address) return {};

  const trimmed = address.trim();
  const provinceMatch = trimmed.match(/\(([^()]+)\)\s*$/);
  let provincia = provinceMatch
    ? displayPlaceName(provinceMatch[1])
    : undefined;
  let withoutProvince = provinceMatch
    ? trimmed.slice(0, provinceMatch.index).trim()
    : trimmed;

  const postcodeSuffix = withoutProvince.match(
    /^(.*?)\s+\d{5}\s*-\s*([\p{L}\s/-]+)$/u,
  );
  if (postcodeSuffix) {
    withoutProvince = postcodeSuffix[1].trim();
    provincia ??= displayPlaceName(postcodeSuffix[2].split("/")[0]);
  }

  const postcodeMatch = withoutProvince.match(/(?<!PARCELA )\b\d{5}\s+(.+)$/i);
  if (postcodeMatch?.[1]) {
    return {
      municipio: displayPlaceName(postcodeMatch[1]),
      provincia,
    };
  }

  const tokens = withoutProvince.split(/\s+/);
  let finalNumberIndex = -1;
  tokens.forEach((token, index) => {
    if (/(?:^|:)\d+[A-Z]?(?:[-/]\d+)?$/i.test(token)) {
      finalNumberIndex = index;
    }
  });
  let suffix = tokens.slice(finalNumberIndex + 1).join(" ").trim();
  if (suffix.includes(".")) suffix = suffix.split(".").at(-1)?.trim() ?? suffix;
  suffix = suffix.replace(/^(?:SUELO|PARCELA)\s+/i, "");
  const plausibleSuffix =
    finalNumberIndex >= 0 &&
    suffix &&
    suffix.length >= 2 &&
    !ROAD_PREFIX.test(suffix) &&
    !/^(?:BIS|DUP|TRIP|ESC|PLT|PTA)\b/i.test(suffix);

  return {
    municipio: plausibleSuffix ? displayPlaceName(suffix) : undefined,
    provincia,
  };
}

/**
 * Extract parcel-level tokens from Catastro addresses for client-side
 * relevance matching against official publications.
 */
export function extractLocalPropertySignals(
  address?: string,
): LocalPropertySignals {
  if (!address) return {};

  const trimmed = address.trim();
  const rural = trimmed.match(
    /pol[ií]gono\s+(\d+)\s+parcela\s+(\d+)\s+([^.]+?)(?:\.|$)/i,
  );
  if (rural) {
    return {
      poligono: rural[1],
      parcela: rural[2],
      paraje: displayPlaceName(rural[3]),
    };
  }

  const withoutProvince = trimmed.replace(/\s*\([^()]+\)\s*$/, "").trim();
  const withoutPostcode = withoutProvince
    .replace(/\s+\d{5}(?:\s*-\s*[\p{L}\s/-]+)?$/iu, "")
    .trim();
  const urban = withoutPostcode.match(
    /^(CL|CALLE|AV|AVDA|AVENIDA|PZ|PLAZA|PS|PASEO|CTRA|CARRETERA|CM|CAMINO|TR|TRAVESIA)\s+(.+?)\s+(?:\d+|Ndup:\d+)/i,
  );
  if (urban && ROAD_LABEL.test(urban[1])) {
    const street = urban[2]
      .replace(/-SA\b/i, "")
      .replace(/\s+/g, " ")
      .trim();
    if (street.length >= 2) {
      return { via: displayPlaceName(street) };
    }
  }

  return {};
}
