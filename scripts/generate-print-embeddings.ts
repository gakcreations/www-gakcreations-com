import { generateEmbeddings } from "@lovable.dev/ai-gateway";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { artworks } from "../src/data/artworks";
import { eligiblePrints, printEmbeddingText } from "../src/lib/print-quiz";

const catalogue = eligiblePrints(artworks, "any");
const records: { slug: string; fingerprint: string; vector: string }[] = [];
for (let start = 0; start < catalogue.length; start += 20) {
  const batch = catalogue.slice(start, start + 20);
  const result = await generateEmbeddings({ model: "google/gemini-embedding-2", input: batch.map(printEmbeddingText) });
  for (const embedding of result.data) {
    const work = batch[embedding.index];
    if (!work || !Array.isArray(embedding.embedding)) throw new Error("Invalid catalogue embedding response");
    const vector = new Float32Array(embedding.embedding);
    records.push({ slug: work.slug,
      fingerprint: createHash("sha256").update(printEmbeddingText(work)).digest("hex"),
      vector: Buffer.from(vector.buffer).toString("base64") });
  }
  console.log(`Embedded ${records.length}/${catalogue.length} prints`);
}
if (records.length !== catalogue.length) throw new Error("Incomplete catalogue embeddings");
await mkdir("src/data/print-quiz", { recursive: true });
await writeFile("src/data/print-quiz/embeddings.json", JSON.stringify({ model: "google/gemini-embedding-2", records }));