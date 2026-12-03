import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { getArtwork, homepageFeaturedArtworks, HOMEPAGE_FEATURED_SLUGS, otherEditions, artworks } from "../data/artworks";
import { filterArtworks } from "./artwork-search";
import { buildLlmsTxt } from "../routes/llms[.]txt";
import { productNode } from "./seo";
import { imageManifest } from "./image-manifest";

describe("listing-specific product material", () => {
  test("the waves canvas listing remains canvas in Product data", () => {
    const artwork = getArtwork("waves-matte-canvas");
    if (!artwork) throw new Error("Missing canvas listing");
    const node = productNode(artwork, {
      includeOffer: true,
      pageUrl: "https://www.gakcreations.com/artwork/waves-matte-canvas",
    });
    assert.equal(node["@type"], "Product");
    if (!("offers" in node)) throw new Error("Missing canvas offer");
    assert.equal(node.material, "Matte canvas");
    assert.equal(node.offers.price, "46.85");
    assert.equal(node.offers.priceCurrency, "USD");
    assert.equal(node.offers.url, "https://artprints.gakcreations.com/product/29106517/fuerteventura-waves-matte-canvas-print-symphony-of-waves-framed-wall-art");
  });

  test("the framed Saintes edition retains its own listing and paper material", () => {
    const artwork = getArtwork("cathedral-saintes-framed");
    if (!artwork) throw new Error("Missing framed cathedral listing");
    const node = productNode(artwork, { includeOffer: true });
    assert.equal(node["@type"], "Product");
    if (!("offers" in node)) throw new Error("Missing framed offer");
    assert.equal(node.material, "310gsm fine art or 260gsm semi-gloss paper");
    assert.deepEqual(node.additionalProperty.find((p) => p.name === "Presentation"), {
      "@type": "PropertyValue", name: "Presentation", value: "Framed paper poster (matte black pinewood frame)",
    });
    assert.equal(node.offers.price, "100.73");
    assert.equal(node.offers.url, "https://artprints.gakcreations.com/product/28619889/cathedral-saint-pierre-saintes-france-framed-paper-poster");
  });

  test("a work without a purchasable listing does not become a Product offer", () => {
    const artwork = getArtwork("abbaye-aux-dames-saintes");
    if (!artwork) throw new Error("Missing archive drawing");
    const node = productNode(artwork, { includeOffer: true });
    assert.equal(node["@type"], "VisualArtwork");
    assert.equal("offers" in node, false);
  });

  test("the Saintes cathedral listing states its verified watercolour paper", () => {
    const artwork = getArtwork("cathedrale-saint-pierre-saintes");
    if (!artwork) throw new Error("Missing Saintes listing");
    const node = productNode(artwork, { includeOffer: true });
    assert.equal(node["@type"], "Product");
    if (!("material" in node)) throw new Error("Missing material");
    assert.equal(node.material, "Textured 285gsm watercolour paper");
  });

  test("passepartout editions say the outer frame is not included", () => {
    for (const slug of ["symphony-of-waves", "arch-of-wind-and-time", "erosion-gate-passepartout"]) {
      assert.equal(getArtwork(slug)?.productFormat, "Fine art print with passepartout mount (frame not included)");
    }
  });
});

describe("homepage featured prints", () => {
  test("all four featured homepage prints have their own shop listing and price", () => {
    const featured = homepageFeaturedArtworks();
    assert.equal(featured.length, 4);
    assert.equal(featured.length, HOMEPAGE_FEATURED_SLUGS.length);
    for (const a of featured) {
      assert.ok(a.productPath?.startsWith("/product/"), `${a.slug} needs a product listing`);
      assert.ok(Number(a.price) > 0, `${a.slug} needs a price`);
    }
  });
});

describe("other editions cross-sell", () => {
  test("Symphony of Waves offers its framed and canvas editions", () => {
    const a = getArtwork("symphony-of-waves");
    if (!a) throw new Error("Missing listing");
    assert.deepEqual(otherEditions(a).map((e) => e.slug).sort(), ["symphony-of-waves-framed", "waves-matte-canvas"]);
  });

  test("drawings without a listing have no editions", () => {
    const a = getArtwork("volcanic-landscape-fuerteventura");
    if (!a) throw new Error("Missing drawing");
    assert.deepEqual(otherEditions(a), []);
  });
});

describe("artwork search and filters", () => {
  test("'beach' finds coastal prints through synonyms", () => {
    const found = filterArtworks(artworks, { q: "beach" }).map((a) => a.slug);
    assert.ok(found.includes("symphony-of-waves"));
  });

  test("'church' finds the Saintes cathedral", () => {
    const found = filterArtworks(artworks, { q: "church" }).map((a) => a.slug);
    assert.ok(found.includes("cathedrale-saint-pierre-saintes"));
  });

  test("the canvas filter returns only canvas listings", () => {
    const found = filterArtworks(artworks, { format: "canvas" });
    assert.equal(found.length, 25);
    assert.ok(found.every((a) => /canvas/i.test(a.printMaterial ?? "")));
  });

  test("'bahamas' and 'caribbean' find the same Bahamas listings", () => {
    assert.equal(filterArtworks(artworks, { q: "bahamas" }).length, 39);
    assert.equal(filterArtworks(artworks, { q: "caribbean" }).length, 39);
  });

  test("the enquiry filter returns the five drawings not in the shop", () => {
    assert.equal(filterArtworks(artworks, { format: "enquire" }).length, 5);
  });
});

describe("AI summary (llms.txt)", () => {
  test("lists every shop print with USD prices and makes no museum-grade claim", () => {
    const txt = buildLlmsTxt();
    assert.match(txt, /199 prints are listed in the shop, priced from \$10\.15 to \$165\.83/);
    assert.doesNotMatch(txt, /museum-grade|€/i);
  });
});

describe("shop prices", () => {
  test("every listing shows its lowest price and feeds its opening price to Google", () => {
    for (const a of artworks.filter((x) => x.productPath)) {
      assert.ok(Number(a.price) > 0, `${a.slug} needs a from-price`);
      assert.ok(Number(a.listingPrice) >= Number(a.price), `${a.slug}: opening price below from-price`);
    }
    const erosion = getArtwork("erosion-gate-fuerteventura");
    assert.equal(erosion?.price, "59.33");
    assert.equal(erosion?.listingPrice, "321.85");
  });

  test("all 199 shop listings have unique SKUs, pages, titles, pictures and listing links", () => {
    const listed = artworks.filter((a) => a.productPath);
    assert.equal(listed.length, 199);
    for (const key of ["sku", "slug", "productPath", "title", "seoTitle", "image"] as const) {
      assert.equal(new Set(listed.map((a) => a[key])).size, 199, `duplicate ${key}`);
    }
  });

  test("every listing has its picture, sizes and search-result text within length limits", () => {
    for (const a of artworks.filter((x) => x.productPath)) {
      assert.ok(imageManifest[a.image], `${a.slug} has no picture`);
      assert.ok(a.seoTitle.length <= 60, `${a.slug} title too long`);
      assert.ok(a.seoDescription.length <= 160, `${a.slug} description too long`);
    }
  });

  test("blankets and mugs are not filed as prints", () => {
    const home = filterArtworks(artworks, { format: "home" });
    assert.equal(home.length, 5);
    assert.ok(home.every((a) => a.productKind === "blanket" || a.productKind === "mug"));
    assert.equal(getArtwork("whispers-beneath-the-ash-mug")?.price, "10.15");
  });

  test("a drawing that now has shop listings points to them", () => {
    const a = getArtwork("abbaye-aux-dames-saintes");
    if (!a) throw new Error("Missing drawing");
    assert.equal(otherEditions(a).length, 3);
    assert.ok(otherEditions(a).every((e) => e.productPath));
  });

  test("US-only listings say so", () => {
    assert.match(getArtwork("the-listening-palm-fuerteventura")?.shippingNote ?? "", /United States/);
  });
});
