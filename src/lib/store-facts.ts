import { buyableArtworks, formatFromPrice } from "@/data/artworks";
import type { DeliveryRegion } from "@/lib/artwork-display";

/**
 * Store facts shared by the FAQ page and llms.txt so they never drift apart.
 * Delivery and returns figures mirror the shipping and refund policy pages.
 */
export const PRODUCTION_DAYS = "2–7 business days";
/** Delivery estimates per destination; `to` is how the region reads after "Arrives in". */
export const DELIVERY_TIMES: Array<{ key: DeliveryRegion; region: string; to: string; days: string }> = [
  { key: "us", to: "the US", region: "United States", days: "4–8 business days after production" },
  { key: "canada", to: "Canada", region: "Canada", days: "5–10 business days after production" },
  { key: "europe", to: "Europe", region: "Europe & United Kingdom", days: "5–10 business days after production" },
  { key: "oceania", to: "Australia & NZ", region: "Australia & New Zealand", days: "10–20 business days after production" },
  { key: "world", to: "your country", region: "Rest of the world", days: "10–30 business days after production" },
];
export const DEFECT_CLAIM_DAYS = 30;
export const CANCELLATION_HOURS = 12;

/** Lowest and highest verified "from" prices across all shop listings. */
export function priceRange() {
  const listed = buyableArtworks();
  const sorted = [...listed].sort((a, b) => Number(a.price) - Number(b.price));
  return {
    count: listed.length,
    lowest: sorted[0] ? formatFromPrice(sorted[0])!.replace("From ", "") : null,
    highest: sorted.at(-1) ? formatFromPrice(sorted.at(-1)!)!.replace("From ", "") : null,
  };
}

/**
 * One-line delivery reassurance for a visitor's region, built only from the
 * shipping policy's own figures. The UK shares Europe's estimate.
 */
export function dispatchNote(region: DeliveryRegion | null): string {
  const entry = DELIVERY_TIMES.find((d) => d.key === (region === "uk" ? "europe" : region));
  if (!entry) return "Made to order · delivery time depends on country";
  return `Arrives in ${region === "uk" ? "the UK" : entry.to} ${entry.days}`;
}
