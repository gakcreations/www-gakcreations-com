import { generateEmbeddings, GatewayError } from "@lovable.dev/ai-gateway";
import index from "@/data/print-quiz/embeddings.json";
import { artworks } from "@/data/artworks";
import { cosineSimilarity, eligiblePrints, printEmbeddingText, quizEmbeddingText, rankPrints, type QuizAnswers } from "./print-quiz";

async function fingerprint(text: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function decodeVector(encoded: string) {
  const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  return Array.from({ length: bytes.length / 4 }, (_, i) => view.getFloat32(i * 4, true));
}

export async function recommendPrints(answers: QuizAnswers) {
  const candidates = eligiblePrints(artworks, answers.budget);
  if (!candidates.length) return { slugs: [], error: "No prints are currently listed within that budget. Choose a different budget to see more." };
  try {
    const response = await generateEmbeddings({
      model: "google/gemini-embedding-2", input: quizEmbeddingText(answers),
    });
    const query = response.data[0]?.embedding;
    if (!Array.isArray(query)) throw new Error("Invalid query embedding");
    const bySlug = new Map(index.records.map((record) => [record.slug, record]));
    const scores = new Map<string, number>();
    await Promise.all(candidates.map(async (work) => {
      const stored = bySlug.get(work.slug);
      if (!stored || stored.fingerprint !== await fingerprint(printEmbeddingText(work))) return;
      scores.set(work.slug, cosineSimilarity(query, decodeVector(stored.vector)));
    }));
    const slugs = rankPrints(candidates, scores).map((work) => work.slug);
    if (!slugs.length) throw new Error("No current catalogue embeddings");
    return { slugs, error: null };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("Print quiz AI Gateway failure", { code: error.code, ids: error.ids });
    } else {
      console.error("Print quiz matching failed");
    }
    return { slugs: [], error: "Your print suggestions couldn’t be completed. Your choices are saved here; you can try again or browse the artwork." };
  }
}