import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { artworks } from "../data/artworks";
import { artworkName, detectDeliveryRegion, formatLabel } from "./artwork-display";
import { dispatchNote } from "./store-facts";

describe("artwork names shown to visitors", () => {
  it("drops print-on-demand format suffixes", () => {
    assert.equal(artworkName("Symphony of Waves — Framed Poster"), "Symphony of Waves");
    assert.equal(artworkName("Symphony of Waves — Canvas"), "Symphony of Waves");
    assert.equal(artworkName("Symphony of Waves — Matte Canvas Edition"), "Symphony of Waves");
    assert.equal(artworkName("Bahamas Tropical Shores & Breeze (Framed Canvas)"), "Bahamas Tropical Shores & Breeze");
  });

  it("keeps subtitles that are part of the artwork's name", () => {
    assert.equal(artworkName("Mystical Fuerteventura — Dream Nights"), "Mystical Fuerteventura — Dream Nights");
    assert.equal(artworkName("Abbaye aux Dames, Saintes"), "Abbaye aux Dames, Saintes");
  });

  it("leaves no format word at the end of any catalogue name", () => {
    const leftovers = artworks
      .map((a) => artworkName(a.title))
      .filter((name) => /(Framed (Poster|Canvas|Edition)|Matte Poster|Mounted Print|— Canvas|Fleece Blanket|— Mug)\)?$/.test(name));
    assert.deepEqual(leftovers, []);
  });

  it("shortens the listing's format for cards", () => {
    assert.equal(formatLabel({ productFormat: "Framed paper poster (white or black frame)" }), "Framed paper poster");
    assert.equal(formatLabel({}), null);
  });
});

describe("delivery note by region", () => {
  it("detects the visitor's region from the time zone", () => {
    assert.equal(detectDeliveryRegion({ timeZone: "America/Chicago" }), "us");
    assert.equal(detectDeliveryRegion({ timeZone: "America/Toronto" }), "canada");
    assert.equal(detectDeliveryRegion({ timeZone: "Europe/London" }), "uk");
    assert.equal(detectDeliveryRegion({ timeZone: "Atlantic/Canary" }), "europe");
    assert.equal(detectDeliveryRegion({ timeZone: "America/Sao_Paulo" }), "world");
    assert.equal(detectDeliveryRegion({ timeZone: "UTC", languages: ["en-GB"] }), "uk");
    assert.equal(detectDeliveryRegion({}), null);
  });

  it("states only the shipping policy's delivery estimates", () => {
    assert.equal(dispatchNote("us"), "Arrives in the US 4–8 business days after production");
    assert.equal(dispatchNote("canada"), "Arrives in Canada 5–10 business days after production");
    assert.equal(dispatchNote("uk"), "Arrives in the UK 5–10 business days after production");
    assert.equal(dispatchNote("europe"), "Arrives in Europe 5–10 business days after production");
    assert.equal(dispatchNote("world"), "Arrives in your country 10–30 business days after production");
    assert.equal(dispatchNote(null), "Made to order · delivery time depends on country");
    for (const region of ["us", "canada", "uk", "europe", "oceania", "world", null] as const) {
      assert.doesNotMatch(dispatchNote(region), /archival|locally/i);
    }
  });
});
