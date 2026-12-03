import type { Artwork } from "@/data/artworks";
import { z } from "zod";

export const rooms = ["Living room", "Bedroom", "Home office", "Hallway"] as const;
export const styles = ["Coastal & tranquil", "Architecture & detail", "Colourful & expressive", "Black & white"] as const;
export const budgets = ["50", "100", "200", "any"] as const;
export const quizSchema = z.object({
  room: z.enum(rooms),
  style: z.enum(styles),
  budget: z.enum(budgets),
});
export type QuizAnswers = z.infer<typeof quizSchema>;

export function eligiblePrints(catalogue: Artwork[], budget: QuizAnswers["budget"]) {
  const maximum = budget === "any" ? Infinity : Number(budget);
  return catalogue.filter((work) => work.productPath?.startsWith("/product/") &&
    (!work.productKind || work.productKind === "wall-art") && work.priceCurrency === "USD" &&
    work.price && Number.isFinite(Number(work.price)) && Number(work.price) > 0 && Number(work.price) <= maximum);
}

export function printEmbeddingText(work: Artwork) {
  return [work.title, work.description, work.alt, work.medium, work.place,
    ...work.keywords, ...work.hanging, ...work.collections].join(". ");
}

export function quizEmbeddingText(answers: QuizAnswers) {
  const mood: Record<QuizAnswers["style"], string> = {
    "Coastal & tranquil": "Calm coastal wall art, sea, shore, ocean, islands, gentle nature and relaxing landscapes",
    "Architecture & detail": "Architectural drawings, buildings, landmarks, churches, detailed linework and travel sketches",
    "Colourful & expressive": "Colourful contemporary mixed-media collages, expressive abstract shapes and vibrant travel art",
    "Black & white": "Monochrome black and white pen and ink drawings, minimal palette, graphic contrast and fine lines",
  };
  return `Wall art for a ${answers.room.toLowerCase()}. ${mood[answers.style]}. Suitable to hang in a ${answers.room.toLowerCase()}.`;
}

export function cosineSimilarity(a: number[], b: number[]) {
  if (a.length === 0 || a.length !== b.length) return -1;
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i] ?? 0, y = b[i] ?? 0;
    dot += x * y; aa += x * x; bb += y * y;
  }
  return aa && bb ? dot / Math.sqrt(aa * bb) : -1;
}

export function rankPrints(candidates: Artwork[], scores: Map<string, number>, count = 3) {
  const used = new Set<string>();
  return [...candidates].filter((work) => scores.has(work.slug))
    .sort((a, b) => (scores.get(b.slug) ?? -1) - (scores.get(a.slug) ?? -1))
    .filter((work) => {
      const key = work.artworkGroup ?? work.slug;
      if (used.has(key)) return false;
      used.add(key);
      return true;
    }).slice(0, count);
}