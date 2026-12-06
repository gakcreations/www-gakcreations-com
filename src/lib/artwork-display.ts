/**
 * How artworks are named and described to visitors. Records keep their full
 * shop-listing title (search results, Product data and the Merchant feed need
 * it to tell editions apart); pages show the artwork's own name and put the
 * format in a separate line or selector.
 */

const FORMAT_WORDS = "Framed|Matte|Mounted|Watercolour Paper|Passepartout|Fleece|Canvas|Mug";
const FORMAT_SUFFIX = new RegExp(`\\s+[—–-]\\s+(?:${FORMAT_WORDS})\\b[^—–]*$`, "i");
const FORMAT_BRACKET = new RegExp(`\\s+\\((?:${FORMAT_WORDS})\\b[^)]*\\)$`, "i");

/** "Symphony of Waves — Framed Poster" → "Symphony of Waves". Subtitles that are not formats stay. */
export function artworkName(title: string): string {
  return title.replace(FORMAT_BRACKET, "").replace(FORMAT_SUFFIX, "").trim();
}

/** Short format for cards, in the listing's own words: "Framed paper poster (white or black frame)" → "Framed paper poster". */
export function formatLabel(work: { productFormat?: string | undefined }): string | null {
  const label = work.productFormat?.replace(/\s*\(.*\)$/, "").trim();
  return label ? label : null;
}

export type DeliveryRegion = "us" | "canada" | "uk" | "europe" | "oceania" | "world";

const UK_ZONES = new Set(["Europe/London", "Europe/Belfast", "Europe/Jersey", "Europe/Guernsey", "Europe/Isle_of_Man"]);
const US_ZONES =
  /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Menominee|Metlakatla|Yakutat|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+|Indianapolis|Louisville)|Pacific\/Honolulu|US\/.+)$/;
const CANADA_ZONES =
  /^(America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Whitehorse|Yellowknife|Iqaluit|Dawson|Dawson_Creek|Fort_Nelson|Glace_Bay|Goose_Bay|Inuvik|Rankin_Inlet|Resolute|Swift_Current|Cambridge_Bay|Thunder_Bay|Nipigon|Creston|Atikokan|Blanc-Sablon)|Canada\/.+)$/;
const EUROPE_ZONES_ELSEWHERE = new Set(["Atlantic/Canary", "Atlantic/Madeira", "Atlantic/Azores", "Atlantic/Reykjavik", "Africa/Ceuta"]);
const NOT_COVERED_AS_EUROPE = /^Europe\/(Moscow|Minsk|Kaliningrad|Samara|Saratov|Volgograd|Astrakhan|Ulyanovsk|Kirov|Simferopol|Istanbul)$/;
const LANGUAGE_REGIONS: Record<string, DeliveryRegion> = {
  "en-us": "us",
  "en-ca": "canada",
  "fr-ca": "canada",
  "en-gb": "uk",
  "en-au": "oceania",
  "en-nz": "oceania",
};

/**
 * Where an order is most likely to be delivered, from the browser's time zone
 * (then its language). Returns null when neither says, so the page can show a
 * note that fits every country.
 */
export function detectDeliveryRegion(input: {
  timeZone?: string | undefined;
  languages?: readonly string[] | undefined;
}): DeliveryRegion | null {
  const zone = input.timeZone ?? "";
  if (UK_ZONES.has(zone)) return "uk";
  if (US_ZONES.test(zone)) return "us";
  if (CANADA_ZONES.test(zone)) return "canada";
  if (EUROPE_ZONES_ELSEWHERE.has(zone)) return "europe";
  if (zone.startsWith("Europe/")) return NOT_COVERED_AS_EUROPE.test(zone) ? "world" : "europe";
  if (zone.startsWith("Australia/") || zone === "Pacific/Auckland" || zone === "Pacific/Chatham") return "oceania";
  if (zone && zone !== "UTC" && !zone.startsWith("Etc/")) return "world";
  return LANGUAGE_REGIONS[(input.languages?.[0] ?? "").toLowerCase()] ?? null;
}
