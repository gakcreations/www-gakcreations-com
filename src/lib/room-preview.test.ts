import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  SCENE,
  SIDEBOARD_WIDTH_CM,
  orientSize,
  parseSizeInches,
  placeOnWall,
  presentationOptions,
  sizesMatchingPhoto,
} from "./room-preview";

describe("true proportional scaling", () => {
  test("a 30 × 40 cm print is drawn half as wide as a 60 × 80 cm print", () => {
    const small = placeOnWall({ width: 30 / 2.54, height: 40 / 2.54 });
    const large = placeOnWall({ width: 60 / 2.54, height: 80 / 2.54 });
    assert.ok(Math.abs(small.width - 30) < 0.01);
    assert.ok(Math.abs(large.width - 60) < 0.01);
    assert.ok(Math.abs(large.height / small.height - 2) < 0.01);
  });
  test("a 100 cm print covers half of the 200 cm sideboard", () => {
    const placed = placeOnWall({ width: 100 / 2.54, height: 20 });
    assert.ok(Math.abs(placed.width / SIDEBOARD_WIDTH_CM - 0.5) < 0.001);
  });
  test("every listed size stays on the wall and above the sideboard", () => {
    const sideboardTop = SCENE.height - SCENE.floorDepth - SCENE.sideboardHeight - SCENE.sideboardLegs;
    for (const [w, h] of [[6, 8], [16, 20], [36, 54], [54, 36], [40, 28]] as const) {
      const p = placeOnWall({ width: w, height: h });
      assert.ok(p.y > 0, `${w}×${h} top`);
      assert.ok(p.y + p.height < sideboardTop, `${w}×${h} bottom`);
      assert.ok(p.x > 0, `${w}×${h} side`);
    }
  });
});

describe("sizes", () => {
  test("reads shop sizes and ignores non-sizes", () => {
    assert.deepEqual(parseSizeInches("12″ × 16″"), { width: 12, height: 16 });
    assert.equal(parseSizeInches("11oz"), null);
  });
  test("turns a size to match a landscape drawing", () => {
    assert.deepEqual(orientSize({ width: 12, height: 16 }, true), { width: 16, height: 12 });
    assert.deepEqual(orientSize({ width: 12, height: 16 }, false), { width: 12, height: 16 });
  });
});

describe("shop photos", () => {
  test("keeps only sizes shaped like the photographed product", () => {
    const portrait = [200, 90, 600, 840, 30] as const;
    assert.deepEqual(sizesMatchingPhoto(portrait, ["14″ × 11″", "10″ × 17″", "20″ × 28″", "11oz"]), [
      { width: 11, height: 14 },
      { width: 20, height: 28 },
    ]);
  });
  test("a photo that fills the square is not a product shot", () => {
    assert.deepEqual(sizesMatchingPhoto([0, 0, 1000, 1000, 0], ["12″ × 12″"]), []);
    assert.deepEqual(sizesMatchingPhoto(undefined, ["12″ × 12″"]), []);
  });
});

describe("presentation options come only from the listing", () => {
  const labels = (format: string, features: string[] = []) => presentationOptions(format, features).map((p) => p.label);
  test("only frame colours the listing names are offered", () => {
    assert.deepEqual(labels("Framed paper poster (white, walnut or black frame)"), ["Black frame", "Walnut frame", "White frame"]);
    assert.deepEqual(labels("Framed paper poster (matte black pinewood frame)"), ["Black frame"]);
    assert.deepEqual(labels("Framed paper poster (white or black frame)", ["Frames available in black, walnut and white finishes"]), ["Black frame", "White frame"]);
    assert.deepEqual(labels("Framed paper poster", ["Frames available in black, walnut and white finishes"]), ["Black frame", "Walnut frame", "White frame"]);
    assert.deepEqual(labels("Framed paper poster (hand-crafted wooden frame)", ["Hand-crafted wooden frame"]), ["Framed"]);
  });
  test("unframed, mounted and canvas listings", () => {
    assert.deepEqual(labels("Unframed matte poster"), ["Unframed paper"]);
    assert.deepEqual(labels("Fine art print with passepartout mount (frame not included)"), ["Mounted print"]);
    assert.deepEqual(labels("Stretched canvas print (unframed)"), ["Canvas"]);
    assert.deepEqual(labels("Framed canvas print (black pinewood frame)"), ["Canvas, black frame"]);
  });
  test("blankets and mugs have no wall preview", () => {
    assert.deepEqual(labels("Arctic fleece blanket"), []);
    assert.deepEqual(labels("Ceramic accent mug"), []);
  });
});
