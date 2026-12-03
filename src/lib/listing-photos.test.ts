import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { enhanceRequestSchema, orientationOf } from "./listing-photos";

describe("listing photo studio", () => {
  test("keeps the photo's own shape when choosing the output size", () => {
    assert.equal(orientationOf(2048, 1365), "landscape");
    assert.equal(orientationOf(1365, 2048), "portrait");
    assert.equal(orientationOf(2000, 2048), "square");
  });

  test("rejects clean-up requests that do not name a saved photo", () => {
    assert.equal(enhanceRequestSchema.safeParse({ photoId: "../other", orientation: "square" }).success, false);
    assert.equal(
      enhanceRequestSchema.safeParse({ photoId: "3f2c1b9e-5d1a-4c1e-9a55-0d6b8f0f1a22", orientation: "portrait" }).success,
      true,
    );
  });
});
