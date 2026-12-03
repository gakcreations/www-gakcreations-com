import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { artworks } from "../data/artworks";
import { cosineSimilarity, eligiblePrints, quizSchema, rankPrints } from "./print-quiz";
import index from "../data/print-quiz/embeddings.json";

describe("print quiz recommendations", () => {
  test("a $50 budget includes $50 but excludes $50.01 starting prices", () => {
    const base = eligiblePrints(artworks, "any")[0];
    assert.ok(base);
    assert.deepEqual(eligiblePrints([{ ...base, slug: "exact", price: "50.00" }, { ...base, slug: "over", price: "50.01" }], "50").map((work) => work.slug), ["exact"]);
  });
  test("recommendations only include priced wall-art listings, never mugs or unlisted drawings", () => {
    const base = eligiblePrints(artworks, "any")[0];
    assert.ok(base);
    assert.deepEqual(eligiblePrints([{ ...base, slug: "print" }, { ...base, slug: "mug", productKind: "mug" }, { ...base, slug: "unlisted", productPath: "" }, { ...base, slug: "unpriced", price: "" }], "any").map((work) => work.slug), ["print"]);
  });
  test("all three budget caps are respected", () => {
    const base = eligiblePrints(artworks, "any")[0];
    assert.ok(base);
    for (const budget of ["50", "100", "200"] as const) {
      const eligible = eligiblePrints(artworks, budget);
      assert.ok(eligible.length > 0);
      assert.ok(eligible.every((work) => Number(work.price) <= Number(budget)));
      assert.deepEqual(eligiblePrints([{ ...base, slug: "within", price: budget }, { ...base, slug: "above", price: String(Number(budget) + 0.01) }], budget).map((work) => work.slug), ["within"]);
    }
  });
  test("semantic ranking does not recommend the same artwork group twice", () => {
    const base = eligiblePrints(artworks, "any")[0];
    assert.ok(base);
    const candidates = [{ ...base, slug: "first", artworkGroup: "same" }, { ...base, slug: "edition", artworkGroup: "same" }, { ...base, slug: "other", artworkGroup: "different" }];
    assert.deepEqual(rankPrints(candidates, new Map([["first", 0.9], ["edition", 0.8], ["other", 0.7]])).map((work) => work.slug), ["first", "other"]);
  });
  test("catalogue embedding store covers every currently eligible print", () => {
    assert.equal(index.model, "google/gemini-embedding-2");
    assert.deepEqual(index.records.map((record) => record.slug).sort(), eligiblePrints(artworks, "any").map((work) => work.slug).sort());
    assert.ok(index.records.every((record) => Buffer.from(record.vector, "base64").byteLength === 3072 * 4));
  });
  test("cosine similarity uses vector meaning rather than keyword order", () => {
    assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
    assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
    assert.equal(cosineSimilarity([1, 0], [-1, 0]), -1);
  });
  test("quiz rejects unbounded free text and unknown budgets", () => {
    assert.equal(quizSchema.safeParse({ room: "arbitrary prompt", style: "Black & white", budget: "any" }).success, false);
    assert.equal(quizSchema.safeParse({ room: "Bedroom", style: "Black & white", budget: "5000" }).success, false);
  });
});