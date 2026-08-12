export type PropertyNature = "urbano" | "rustico" | "especial";

export type Owner = {
  id: string;
  name: string;
  color: string;
};

export type Property = {
  id: string;
  ownerId: string;
  nif?: string;
  nature: PropertyNature;
  referenciaCatastral: string;
  direccion: string;
  municipio?: string;
  provincia?: string;
  derechoPct: number;
  superficieConstruidaM2: number | null;
  superficieParcelaM2: number | null;
  uso: string | null;
  valorSuelo: number | null;
  valorConstruccion: number | null;
  valorCatastral: number | null;
  lat: number | null;
  lng: number | null;
  locationError?: string;
};

export type OfficialEventCategory =
  | "expropiacion"
  | "planeamiento"
  | "otro_oficial";

export type OfficialEvent = {
  id: string;
  date: string;
  title: string;
  url: string;
  category: OfficialEventCategory;
  matchedMunicipalities: string[];
  snippet: string;
};

export type ParcelGeometry = {
  referenciaCatastral: string;
  polygons: [number, number][][][];
  officialAreaM2: number | null;
  calculatedAreaM2: number;
  perimeterM: number;
  edgeLengthsM: number[];
};

export type AppData = {
  owners: Owner[];
  properties: Property[];
};

export type ParsedProperty = Omit<
  Property,
  "id" | "ownerId" | "lat" | "lng"
>;

export type ParsedExport = {
  nif?: string;
  properties: ParsedProperty[];
  warnings: string[];
};
