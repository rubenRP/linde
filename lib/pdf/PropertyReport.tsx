import {
  Circle,
  Document,
  G,
  Page,
  Path,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer";
import { createTranslator } from "next-intl";

import type { Owner, ParcelGeometry, Property } from "@/lib/types";
import enMessages from "@/messages/en.json";
import esMessages from "@/messages/es.json";

export type ReportFilters = {
  owners: string[];
  allOwnersSelected: boolean;
  nature: string;
  usage: string;
  search: string;
};

type ReportInput = {
  properties: Property[];
  owners: Owner[];
  parcelGeometries: Record<string, ParcelGeometry>;
  filters: ReportFilters;
  locale: "es" | "en";
};

const COLORS = {
  forest: "#173F3B",
  forestDeep: "#102E2B",
  clay: "#D85A38",
  ink: "#18302D",
  muted: "#63716E",
  line: "#DCE2DB",
  paper: "#F1F4EF",
};

function area(value: number | null, decimal: Intl.NumberFormat) {
  return value == null ? "—" : `${decimal.format(value)} m²`;
}

function money(value: number | null, currency: Intl.NumberFormat) {
  return value == null ? "—" : currency.format(value);
}

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    color: COLORS.ink,
    fontFamily: "Helvetica",
    fontSize: 8.5,
    paddingBottom: 58,
    paddingHorizontal: 38,
    paddingTop: 34,
  },

  masthead: {
    borderBottomColor: COLORS.forestDeep,
    borderBottomWidth: 2,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 12,
  },
  brandRow: { alignItems: "center", flexDirection: "row", gap: 8 },
  brandMark: { height: 22, width: 22 },
  brandName: { fontFamily: "Helvetica-Bold", fontSize: 15, letterSpacing: -0.4 },
  brandTag: { color: COLORS.muted, fontSize: 7, letterSpacing: 1.1 },
  mastheadMeta: { textAlign: "right" },
  mastheadTitle: { fontFamily: "Helvetica-Bold", fontSize: 10 },
  mastheadDate: { color: COLORS.muted, fontSize: 8, marginTop: 3 },

  metrics: { flexDirection: "row", gap: 8, marginTop: 16 },
  metric: {
    backgroundColor: COLORS.paper,
    borderLeftColor: COLORS.forest,
    borderLeftWidth: 2,
    flexGrow: 1,
    flexBasis: 0,
    paddingHorizontal: 9,
    paddingVertical: 8,
  },
  metricLabel: {
    color: COLORS.muted,
    fontSize: 6.5,
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  metricValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
    letterSpacing: -0.4,
    marginTop: 3,
  },

  filters: {
    borderBottomColor: COLORS.line,
    borderBottomWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 14,
    paddingBottom: 12,
  },
  filterChip: {
    backgroundColor: COLORS.paper,
    borderRadius: 2,
    color: COLORS.ink,
    fontSize: 7,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  filterChipLabel: { color: COLORS.muted },

  ownerBand: {
    alignItems: "flex-end",
    borderBottomColor: COLORS.forestDeep,
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
    paddingBottom: 5,
  },
  ownerHeading: { alignItems: "center", flexDirection: "row", gap: 6 },
  ownerName: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    letterSpacing: -0.3,
  },
  ownerDot: { borderRadius: 4, height: 8, width: 8 },
  ownerCount: { color: COLORS.muted, fontSize: 7.5 },

  tableHead: {
    borderBottomColor: COLORS.line,
    borderBottomWidth: 1,
    flexDirection: "row",
    paddingBottom: 4,
    paddingTop: 7,
  },
  headCell: {
    color: COLORS.muted,
    fontSize: 6.5,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },

  row: {
    borderBottomColor: COLORS.line,
    borderBottomWidth: 0.5,
    flexDirection: "row",
    paddingVertical: 6,
  },
  colIndex: { color: COLORS.muted, fontSize: 7, width: "5%" },
  colDetail: { paddingRight: 10, width: "44%" },
  colRight: { textAlign: "right", width: "12.75%" },
  colValue: { textAlign: "right", width: "17.75%" },

  use: { fontFamily: "Helvetica-Bold", fontSize: 9 },
  address: { color: COLORS.ink, fontSize: 7.5, marginTop: 2 },
  reference: { color: COLORS.muted, fontSize: 6.5, marginTop: 2 },
  cellValue: { fontSize: 8.5 },
  cellValueStrong: { fontFamily: "Helvetica-Bold", fontSize: 9 },
  cellNote: { color: COLORS.muted, fontSize: 6.5, marginTop: 2 },

  subtotal: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingTop: 6,
  },
  subtotalLabel: {
    color: COLORS.muted,
    fontSize: 7,
    letterSpacing: 0.6,
    paddingRight: 8,
    textTransform: "uppercase",
  },
  subtotalValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    textAlign: "right",
    width: "17.75%",
  },

  runningHead: {
    color: COLORS.muted,
    fontSize: 6.5,
    left: 38,
    letterSpacing: 0.8,
    position: "absolute",
    textTransform: "uppercase",
    top: 16,
  },

  grandTotal: {
    alignItems: "center",
    backgroundColor: COLORS.forestDeep,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  grandTotalLabel: {
    color: "#FFFFFF",
    fontSize: 7.5,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  grandTotalValue: {
    color: "#FFFFFF",
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
  },

  footer: {
    alignItems: "flex-end",
    borderTopColor: COLORS.line,
    borderTopWidth: 1,
    bottom: 26,
    flexDirection: "row",
    justifyContent: "space-between",
    left: 38,
    paddingTop: 7,
    position: "absolute",
    right: 38,
  },
  footerNote: { color: COLORS.muted, fontSize: 6.5, maxWidth: "78%" },
  footerPage: { color: COLORS.muted, fontSize: 7 },
});

function sum(values: (number | null)[]) {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

export function PropertyReport({
  properties,
  owners,
  parcelGeometries,
  filters,
  locale,
}: ReportInput) {
  const intlLocale = locale === "es" ? "es-ES" : "en-GB";
  const messages = locale === "es" ? esMessages : enMessages;
  const t = createTranslator({ locale, messages });
  const currency = new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
  const decimal = new Intl.NumberFormat(intlLocale, {
    maximumFractionDigits: 0,
  });
  const longDate = new Intl.DateTimeFormat(intlLocale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const filterChips: { label: string; value: string }[] = [
    {
      label: t("pdf.owners"),
      value: filters.allOwnersSelected
        ? t("common.all")
        : (filters.owners.join(", ") || t("pdf.none")),
    },
  ];
  if (filters.nature !== "todos") {
    const natureKey =
      filters.nature === "urbano"
        ? "common.urban"
        : filters.nature === "rustico"
          ? "common.rural"
          : "common.special";
    filterChips.push({ label: t("pdf.type"), value: t(natureKey) });
  }
  if (filters.usage !== "todos") {
    filterChips.push({ label: t("pdf.use"), value: filters.usage });
  }
  if (filters.search) {
    filterChips.push({
      label: t("pdf.search"),
      value: `“${filters.search}”`,
    });
  }
  const ownersById = new Map(owners.map((owner) => [owner.id, owner]));
  const groups = owners
    .map((owner) => ({
      owner,
      items: properties.filter((property) => property.ownerId === owner.id),
    }))
    .filter((group) => group.items.length > 0);

  const orphans = properties.filter(
    (property) => !ownersById.has(property.ownerId),
  );
  if (orphans.length > 0) {
    groups.push({
      owner: {
        id: "no-owner",
        name: t("common.noOwner"),
        color: COLORS.muted,
      },
      items: orphans,
    });
  }

  const totalValue = sum(properties.map((property) => property.valorCatastral));
  const totalPlot = sum(
    properties.map((property) => property.superficieParcelaM2),
  );
  const totalBuilt = sum(
    properties.map((property) => property.superficieConstruidaM2),
  );

  return (
    <Document
      author="Linde"
      subject={t("pdf.subject")}
      title={t("pdf.title")}
    >
      <Page size="A4" style={styles.page}>
        <Text
          fixed
          render={({ pageNumber }) =>
            pageNumber > 1 ? t("pdf.continuation") : ""
          }
          style={styles.runningHead}
        />

        <View fixed style={styles.footer}>
          <Text style={styles.footerNote}>{t("pdf.footer")}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `${pageNumber} / ${totalPages}`
            }
            style={styles.footerPage}
          />
        </View>

        <View style={styles.masthead}>
          <View style={styles.brandRow}>
            <Svg style={styles.brandMark} viewBox="0 0 512 512">
              <Rect width="512" height="512" rx="104" fill={COLORS.clay} />
              <Path
                d="M170 112h104v214h136v88H170z"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="34"
                strokeLinejoin="round"
              />
              <G fill={COLORS.clay}>
                <Circle cx="170" cy="112" r="9" />
                <Circle cx="274" cy="112" r="9" />
                <Circle cx="274" cy="326" r="9" />
                <Circle cx="410" cy="326" r="9" />
                <Circle cx="410" cy="414" r="9" />
                <Circle cx="170" cy="414" r="9" />
              </G>
            </Svg>
            <View>
              <Text style={styles.brandName}>Linde</Text>
              <Text style={styles.brandTag}>{t("pdf.archive")}</Text>
            </View>
          </View>
          <View style={styles.mastheadMeta}>
            <Text style={styles.mastheadTitle}>{t("pdf.reportTitle")}</Text>
            <Text style={styles.mastheadDate}>{longDate.format(new Date())}</Text>
          </View>
        </View>

        <View style={styles.metrics}>
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>{t("pdf.properties")}</Text>
            <Text style={styles.metricValue}>{properties.length}</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>{t("pdf.cadastreValue")}</Text>
            <Text style={styles.metricValue}>{currency.format(totalValue)}</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>{t("pdf.plotArea")}</Text>
            <Text style={styles.metricValue}>{area(totalPlot, decimal)}</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>{t("pdf.builtArea")}</Text>
            <Text style={styles.metricValue}>{area(totalBuilt, decimal)}</Text>
          </View>
        </View>

        <View style={styles.filters}>
          {filterChips.map((chip) => (
            <Text key={chip.label} style={styles.filterChip}>
              <Text style={styles.filterChipLabel}>{chip.label}: </Text>
              {chip.value}
            </Text>
          ))}
        </View>

        {groups.map((group) => {
          const groupValue = sum(
            group.items.map((property) => property.valorCatastral),
          );

          return (
            <View key={group.owner.id}>
              <View style={styles.ownerBand} wrap={false}>
                <View style={styles.ownerHeading}>
                  <View
                    style={[
                      styles.ownerDot,
                      { backgroundColor: group.owner.color },
                    ]}
                  />
                  <Text style={styles.ownerName}>{group.owner.name}</Text>
                </View>
                <Text style={styles.ownerCount}>
                  {t("common.properties", { count: group.items.length })}
                </Text>
              </View>

              <View style={styles.tableHead}>
                <Text style={[styles.headCell, styles.colIndex]}>#</Text>
                <Text style={[styles.headCell, styles.colDetail]}>
                  {t("pdf.property")}
                </Text>
                <Text style={[styles.headCell, styles.colRight]}>
                  {t("pdf.ownership")}
                </Text>
                <Text style={[styles.headCell, styles.colRight]}>
                  {t("pdf.plot")}
                </Text>
                <Text style={[styles.headCell, styles.colRight]}>
                  {t("pdf.built")}
                </Text>
                <Text style={[styles.headCell, styles.colValue]}>
                  {t("pdf.cadastreValue")}
                </Text>
              </View>

              {group.items.map((property, index) => {
                const parcel =
                  parcelGeometries[property.referenciaCatastral.slice(0, 14)];

                return (
                  <View key={property.id} style={styles.row} wrap={false}>
                    <Text style={styles.colIndex}>{index + 1}</Text>
                    <View style={styles.colDetail}>
                      <Text style={styles.use}>
                        {property.uso ?? t("common.property")}
                      </Text>
                      <Text style={styles.address}>{property.direccion}</Text>
                      <Text style={styles.reference}>
                        {property.referenciaCatastral} ·{" "}
                        {t(
                          property.nature === "urbano"
                            ? "common.urban"
                            : property.nature === "rustico"
                              ? "common.rural"
                              : "common.special",
                        )}
                        {property.lat == null &&
                          ` · ${t("app.unlocated")}`}
                      </Text>
                    </View>
                    <Text style={[styles.cellValue, styles.colRight]}>
                      {decimal.format(property.derechoPct)} %
                    </Text>
                    <View style={styles.colRight}>
                      <Text style={styles.cellValue}>
                        {area(property.superficieParcelaM2, decimal)}
                      </Text>
                      {parcel?.officialAreaM2 != null && (
                        <Text style={styles.cellNote}>
                          {t("pdf.measured", {
                            area: area(parcel.officialAreaM2, decimal),
                          })}
                        </Text>
                      )}
                    </View>
                    <Text style={[styles.cellValue, styles.colRight]}>
                      {area(property.superficieConstruidaM2, decimal)}
                    </Text>
                    <Text style={[styles.cellValueStrong, styles.colValue]}>
                      {money(property.valorCatastral, currency)}
                    </Text>
                  </View>
                );
              })}

              <View style={styles.subtotal} wrap={false}>
                <Text style={styles.subtotalLabel}>
                  {t("pdf.totalOwner", { owner: group.owner.name })}
                </Text>
                <Text style={styles.subtotalValue}>
                  {currency.format(groupValue)}
                </Text>
              </View>
            </View>
          );
        })}

        {groups.length > 1 && (
          <View style={styles.grandTotal} wrap={false}>
            <Text style={styles.grandTotalLabel}>
              {t("pdf.grandTotal", { count: properties.length })}
            </Text>
            <Text style={styles.grandTotalValue}>
              {currency.format(totalValue)}
            </Text>
          </View>
        )}
      </Page>
    </Document>
  );
}

export async function buildPropertyReport(input: ReportInput): Promise<Blob> {
  return pdf(<PropertyReport {...input} />).toBlob();
}
