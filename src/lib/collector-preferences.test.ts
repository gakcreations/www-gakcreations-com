import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  detectCollectorPreferences,
  formatDimensions,
  formatFromGalleryPrice,
  formatGalleryPrice,
  formatSizeLabel,
  parseStoredPreferences,
} from "./collector-preferences";

describe("first-visit detection", () => {
  test("US visitors get inches and dollars", () => {
    assert.deepEqual(detectCollectorPreferences({ timeZone: "America/New_York", languages: ["es"] }), { unit: "in", currency: "USD" });
    assert.deepEqual(detectCollectorPreferences({ timeZone: "UTC", languages: ["en-US"] }), { unit: "in", currency: "USD" });
  });
  test("UK visitors get centimetres and pounds", () => {
    assert.deepEqual(detectCollectorPreferences({ timeZone: "Europe/London", languages: ["en-US"] }), { unit: "cm", currency: "GBP" });
    assert.deepEqual(detectCollectorPreferences({ timeZone: "UTC", languages: ["en-GB"] }), { unit: "cm", currency: "GBP" });
  });
  test("European visitors get centimetres and euros", () => {
    assert.deepEqual(detectCollectorPreferences({ timeZone: "Europe/Madrid", languages: ["es-ES"] }), { unit: "cm", currency: "EUR" });
    assert.deepEqual(detectCollectorPreferences({ timeZone: "Atlantic/Canary", languages: ["en-US"] }), { unit: "cm", currency: "EUR" });
  });
});

describe("saved preferences", () => {
  test("a saved choice is read back and junk is ignored", () => {
    assert.deepEqual(parseStoredPreferences('{"unit":"cm","currency":"GBP"}'), { unit: "cm", currency: "GBP" });
    assert.equal(parseStoredPreferences('{"unit":"mm","currency":"GBP"}'), null);
    assert.equal(parseStoredPreferences("not json"), null);
  });
});

describe("size helper", () => {
  test("12 × 16 in becomes 30 × 40 cm", () => {
    assert.equal(formatDimensions(12, 16, "in"), "12 × 16 in");
    assert.equal(formatDimensions(12, 16, "cm"), "30 × 40 cm");
  });
  test("sizes that are not near a round metric size keep the true centimetre", () => {
    assert.equal(formatDimensions(11, 14, "cm"), "28 × 35 cm");
  });
  test("shop size labels convert and other labels pass through", () => {
    assert.equal(formatSizeLabel("24″ × 36″", "cm"), "60 × 90 cm");
    assert.equal(formatSizeLabel("24″ × 36″", "in"), "24 × 36 in");
    assert.equal(formatSizeLabel("11oz", "cm"), "11oz");
  });
});

describe("price helper", () => {
  test("$30 shows as $30, €30 and £25 with no cents", () => {
    assert.equal(formatGalleryPrice(30, "USD"), "$30");
    assert.equal(formatGalleryPrice(30, "EUR"), "€30");
    assert.equal(formatGalleryPrice(30, "GBP"), "£25");
  });
  test("a From price never shows less than the shop's dollar price", () => {
    assert.equal(formatGalleryPrice(59.81, "USD"), "$60");
    assert.equal(formatGalleryPrice(42.38, "USD"), "$43");
  });
  test("converted prices are marked as a guide and unpriced works show nothing", () => {
    assert.equal(formatFromGalleryPrice({ price: "30.00", priceCurrency: "USD" }, "USD"), "From $30");
    assert.equal(formatFromGalleryPrice({ price: "30.00", priceCurrency: "USD" }, "EUR"), "From ≈ €30");
    assert.equal(formatFromGalleryPrice({}, "EUR"), null);
  });
});
