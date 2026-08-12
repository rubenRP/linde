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

export type OfficialSourceId = "boe" | "bocyl" | "bop-leon";
export type OfficialMatchLevel = "municipio" | "parcela";
export type ImpactDirection = "adversa" | "incierta" | "favorable";

export type OfficialEvent = {
  id: string;
  date: string;
  title: string;
  url: string;
  category: OfficialEventCategory;
  matchedMunicipalities: string[];
  snippet: string;
  source: OfficialSourceId;
  sourceLabel: string;
  scope: "estatal" | "autonomico" | "provincial";
  matchLevel: OfficialMatchLevel;
  impactDirection: ImpactDirection;
  relevanceScore?: number;
  matchedEvidence?: string[];
};

export type OfficialSearchWindow = {
  source: OfficialSourceId;
  from: string;
  to: string;
  municipalitiesKey: string;
  fetchedAt: string;
};

export type OfficialCache = {
  events: OfficialEvent[];
  windows: OfficialSearchWindow[];
};

export type PlanningFinding = {
  layer: string;
  layerLabel: string;
  values: Record<string, string | number | boolean | null>;
};

export type PlanningAssessment = {
  provider: "castilla-y-leon";
  sourceLabel: string;
  sourceUrl: string;
  approximate: true;
  sampledPoints: number;
  findings: PlanningFinding[];
  fetchedAt: string;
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
