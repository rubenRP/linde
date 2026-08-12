"use client";

import { get, set } from "idb-keyval";

import { extractAdministrativeArea } from "./catastro/location.ts";
import type {
  AppData,
  OfficialCache,
  OfficialSourceId,
  Owner,
  ParsedExport,
  Property,
} from "./types.ts";

const STORAGE_KEY = "catastro-properties-v1";
const OFFICIAL_CACHE_KEY = "official-environment-v1";
const OFFICIAL_PREFERENCES_KEY = "official-environment-preferences-v1";

export const EMPTY_DATA: AppData = {
  owners: [],
  properties: [],
};

export const OWNER_COLORS = [
  "#D85A38",
  "#147D73",
  "#DA9B25",
  "#315B8A",
  "#894C7D",
  "#5A7338",
];

export async function loadAppData(): Promise<AppData> {
  const stored = await get<AppData>(STORAGE_KEY);
  if (!stored || !Array.isArray(stored.owners) || !Array.isArray(stored.properties)) {
    return EMPTY_DATA;
  }
  return {
    ...stored,
    properties: stored.properties.map((property) => {
      const area = extractAdministrativeArea(property.direccion);
      return {
        ...property,
        municipio: area.municipio ?? property.municipio,
        provincia: area.provincia ?? property.provincia,
      };
    }),
  };
}

export async function saveAppData(data: AppData): Promise<void> {
  await set(STORAGE_KEY, data);
}

export function createOwner(name: string, existingOwners: Owner[]): Owner {
  const normalizedName = name.trim();
  if (!normalizedName) throw new Error("El nombre del propietario es obligatorio.");

  return {
    id: crypto.randomUUID(),
    name: normalizedName,
    color: OWNER_COLORS[existingOwners.length % OWNER_COLORS.length],
  };
}

export function mergeOwnerImport(
  current: AppData,
  owner: Owner,
  parsed: ParsedExport,
): AppData {
  const owners = current.owners.some((item) => item.id === owner.id)
    ? current.owners
    : [...current.owners, owner];
  const existingById = new Map(
    current.properties.map((property) => [property.id, property]),
  );

  for (const imported of parsed.properties) {
    const id = `${owner.id}:${imported.referenciaCatastral}`;
    const existing = existingById.get(id);
    const property: Property = {
      ...imported,
      id,
      ownerId: owner.id,
      lat: existing?.lat ?? null,
      lng: existing?.lng ?? null,
      municipio: existing?.municipio,
      provincia: existing?.provincia,
      locationError: existing?.locationError,
    };
    existingById.set(id, property);
  }

  return {
    owners,
    properties: [...existingById.values()],
  };
}

export function replaceProperties(
  current: AppData,
  properties: Property[],
): AppData {
  const updates = new Map(properties.map((property) => [property.id, property]));
  return {
    ...current,
    properties: current.properties.map(
      (property) => updates.get(property.id) ?? property,
    ),
  };
}

export function replaceOwnerImport(
  current: AppData,
  owner: Owner,
  parsed: ParsedExport,
): AppData {
  const withoutOwner = {
    owners: current.owners.filter((item) => item.id !== owner.id),
    properties: current.properties.filter(
      (property) => property.ownerId !== owner.id,
    ),
  };
  return mergeOwnerImport(withoutOwner, owner, parsed);
}

export function removeProperty(current: AppData, propertyId: string): AppData {
  return {
    ...current,
    properties: current.properties.filter(
      (property) => property.id !== propertyId,
    ),
  };
}

export function removeOwner(current: AppData, ownerId: string): AppData {
  return {
    owners: current.owners.filter((owner) => owner.id !== ownerId),
    properties: current.properties.filter(
      (property) => property.ownerId !== ownerId,
    ),
  };
}

export function renameOwner(
  current: AppData,
  ownerId: string,
  name: string,
): AppData {
  const normalizedName = name.trim();
  if (!normalizedName) throw new Error("El nombre del propietario es obligatorio.");

  return {
    ...current,
    owners: current.owners.map((owner) =>
      owner.id === ownerId ? { ...owner, name: normalizedName } : owner,
    ),
  };
}

export async function clearAppData(): Promise<void> {
  await Promise.all([
    set(STORAGE_KEY, EMPTY_DATA),
    set(OFFICIAL_CACHE_KEY, { events: [], windows: [] }),
  ]);
}

export const EMPTY_OFFICIAL_CACHE: OfficialCache = {
  events: [],
  windows: [],
};

export type OfficialPreferences = {
  rangeDays: 30 | 90 | 365;
  sources: OfficialSourceId[];
  includeGeneralMunicipal: boolean;
};

export async function loadOfficialCache(): Promise<OfficialCache> {
  const stored = await get<OfficialCache>(OFFICIAL_CACHE_KEY);
  if (!stored || !Array.isArray(stored.events) || !Array.isArray(stored.windows)) {
    return EMPTY_OFFICIAL_CACHE;
  }
  return stored;
}

export async function saveOfficialCache(cache: OfficialCache): Promise<void> {
  await set(OFFICIAL_CACHE_KEY, cache);
}

export async function loadOfficialPreferences(): Promise<OfficialPreferences> {
  const stored = await get<OfficialPreferences>(OFFICIAL_PREFERENCES_KEY);
  return {
    rangeDays: stored?.rangeDays ?? 90,
    sources: stored?.sources ?? ["boe", "bocyl", "bop-leon"],
    includeGeneralMunicipal: stored?.includeGeneralMunicipal ?? false,
  };
}

export async function saveOfficialPreferences(
  preferences: OfficialPreferences,
): Promise<void> {
  await set(OFFICIAL_PREFERENCES_KEY, preferences);
}
