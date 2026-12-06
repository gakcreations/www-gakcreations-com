# Full store audit & fixes (2026-11-09)

- [x] Use verified shop-listing details (paper, frame, sizes) on every buyable artwork page and in Product data.
- [x] Remove blanket "museum-grade / archival pigment" claims the listings don't confirm (pages, guides, journal, llms.txt, manifest).
- [x] Artwork pages: "other editions" cross-sell, prices on companion pieces.
- [x] All-artwork page: honest intro, prices, theme/format filters and a search box with synonyms.
- [x] Image entries in the sitemap for Google Images; AI-readable llms.txt generated from live data.
- [x] New FAQ and Accessibility pages, linked in the footer.
- [x] Shorten over-long titles/descriptions (guides, about, contact, policies, collections).
- [x] Fix production hydration mismatch (page re-render, CLS 0.22) and header wrap shift.
- [x] Tests, browser check, and the prioritised audit report in Files.
- [x] Remove Klaviyo website scripts and unused types; preserve the studio signup form.

Blocked on owner (outside the site):
- Printify: "Syphonmy" typo, size-count contradictions, check "from" prices on framed listings, list the five unlisted drawings, shop tags.
- Google Merchant Center submission, Google reviews, second GA tag in GTM.

# Google Merchant Center walkthrough (2026-11-18)
- [ ] Guide owner one screen at a time (waits on owner finishing each step in Google).

# New shop prints: SEO, tags and rich results (2026-12-03)
- [x] Add the 27 newest shop listings (Bahamas, Barcelona, Rome, Fuerteventura maps) as artwork pages with keywords, Product data, images and feed entries.
- [x] New Bahamas collection; shop prints listed on every collection page.
- [x] Correct "From" prices on the 16 earlier listings (lowest variant) while the Google feed keeps each listing's opening price.

# All shop products on the website (2026-12-03)
- [x] Add the 156 remaining in-stock, distinct shop listings (France, Saintes, Lanzarote, Bahamas, Gaudí, collages, blankets, mug) with pictures, prices, sizes, Product data and Google feed entries — 199 listings on the site.
- [x] Three sketchbook drawings (Abbaye aux Dames, Guggenheim Bilbao, San Juan de Baños) now point to their shop editions.
- [x] Owner confirmed: one page per repeated listing and leaving out prints sold out in every size.

# Print recommendation quiz (2026-12-03)
- [x] Add a three-question room, style and budget quiz with AI Gateway catalogue matching and specific shop links.
- [x] Verify budget/listing rules and complete the quiz on desktop and mobile; 27 tests passed and failed requests preserve choices.

# Photo studio for listing photos (2026-12-03)
- [x] Private owner page to upload listing photos; AI Gateway cleans background and lighting in three showroom looks; results saved and downloadable (owner confirmed: download).
- [x] Pick pictures already on the website instead of uploading them again.
- [x] Give the owner's chosen Google account access; owner access is assigned on first verified sign-in.

# Homepage editorial refresh (2026-12-06)
- [x] Refresh the six-collection introduction, sketchbook and worldwide printing copy, and storefront banner; remove the address beneath its button without changing styling.
- [x] Verify the updated homepage and storefront link at desktop and phone sizes; no page errors or horizontal overflow.
