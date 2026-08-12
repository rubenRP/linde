import { createOfficialEvent } from "./core.ts";
import type { OfficialEvent } from "../types.ts";

function decodeHtml(value: string): string {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseBopLeonHtml(
  html: string,
  date: string,
  municipalities: string[],
): OfficialEvent[] {
  const events: OfficialEvent[] = [];
  const linkPattern =
    /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of html.matchAll(linkPattern)) {
    const title = decodeHtml(match[2]);
    if (title.length < 12) continue;
    const href = new URL(match[1], "https://bop.dipuleon.es").toString();
    const event = createOfficialEvent({
      id: `${date}:${href}`,
      date,
      title,
      url: href,
      source: "bop-leon",
      municipalities,
    });
    if (event) events.push(event);
  }
  return events;
}

export function bopLeonIssueUrl(date: string): string {
  const formatted = `${date.slice(6, 8)}-${date.slice(4, 6)}-${date.slice(0, 4)}`;
  return `https://bop.dipuleon.es/publica/consulta-de-bops/buscador/BOP-${formatted}/`;
}
