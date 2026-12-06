<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep listing-specific print material and presentation in the canonical artwork records and reuse them in page facts and Product schema; original artwork medium must not mislabel a canvas reproduction as paper.
- Every purchase button must lead to a specific shop listing: homepage featured prints come from listed, priced artworks, and drawings without a listing show an email enquiry plus listed alternatives instead of a generic shop link; why: generic shop links lost buyers.
- Never state print materials or quality (e.g. museum-grade paper) that the shop listing does not confirm; omit the field instead; why: Google Merchant misrepresentation risk.
- Keep the root `shellComponent` (`<html lang><head><HeadContent/></head><body>…<Scripts/></body>`); rendering HeadContent/Scripts inside the body fragment caused a production hydration mismatch that re-rendered every page and produced CLS ≈0.22.
- Primary header nav stays a single non-wrapping row (horizontal scroll on small screens); wrapping changed header height when web fonts loaded and shifted the whole page.
- `/llms.txt` and the FAQ are generated from artwork records and `src/lib/store-facts.ts`; never hand-edit a static llms.txt in public/, so AI summaries can't drift from prices, formats or policies.
- Shop-listing sizes and feature bullets live on artwork records (`listingSizes`, `listingFeatures`) copied from the live listing; omit "Available in N sizes" bullets because the listings' own counts contradict their size tables.
- Artwork `price` is the lowest variant price in the shop listing (shown as "From …" and in the page's Offer); `listingPrice` is the price the listing shows when it opens and is what `/merchant-feed.xml` sends; why: Google compares the feed price with the landing page, while "From" must be the true minimum.
- Every shop-listed artwork appears automatically in its collections' "Prints you can buy now" section via the `collections` slugs on its record; a collection's hand-written `works` list is editorial only.
- Bulk shop listings live in `src/data/artworks-shop-catalog.ts` as compact rows (one per listing) plus one record per artwork, expanded into `Artwork` records at load, with image-manifest entries derived from their slugs; why: full hand-written records for every listing would bloat server memory. Regenerate with `scripts/shop-catalog/`; move the catalogue to the database if it keeps growing.
- The site carries one page per distinct shop listing title (the newest in-stock copy) and skips listings sold out in every size; why: duplicate pages compete in search and sold-out buy buttons lose buyers.
- Listings that are not wall art set `productKind` (`blanket`, `mug`) so the page wording, format filter and Merchant feed category don't call them prints.
- The public print quiz uses AI Gateway embeddings with native vector dimensions, generated offline by `scripts/generate-print-embeddings.ts` and bundled server-only; regenerate after catalogue text changes, and filter canonical listed wall art by minimum USD price before semantic ranking so suggestions cannot invent products or exceed the selected starting-price budget.

- The photo studio (`/photo-studio`, `/api/studio/enhance`) is owner-only: the endpoint itself checks the bearer token and the `admin` role (`has_role`), and all reads/writes run as that user under RLS; why: each clean-up spends AI credits. Owner emails in `studio_admin_emails` get the role automatically at first sign-in.
- Listing-photo clean-up streams from the image-edit model and saves the result to the private `listing-photos` bucket before answering; the prompt must forbid changing the artwork or adding/removing a frame; why: a listing photo that differs from the product misleads buyers.

- Visitor-facing prices and print sizes on cards and artwork pages render through `FromPrice` / `useSizeLabel` (`src/components/CollectorPreferences.tsx`, helpers in `src/lib/collector-preferences.ts`); Product schema, the Merchant feed, the FAQ and `llms.txt` stay in exact US dollars and inches; why: the shop charges in USD, so other currencies are rounded-up guide figures marked "≈" and must never reach Google. Server and first client render use inches/USD; the saved or detected choice applies in an effect to avoid hydration mismatch.

- "View in a Room" (`src/components/RoomView.tsx`, maths in `src/lib/room-preview.ts`) shows the shop's own product photo cropped by `src/data/room-crops.json` at true scale; presentation and frame-colour choices come only from the listing's format and feature text, and listings without a clean product photo or matching sizes show no room tab; why: a drawn frame or size the listing does not sell misleads buyers. Re-run `scripts/room-preview/measure-crops.py` after adding shop photos.

- Visitor-facing artwork names render through `artworkName` and card formats through `formatLabel` (`src/lib/artwork-display.ts`); records, SEO titles, Product schema and the Merchant feed keep the full listing title; why: Google needs titles that tell editions apart, while pages show the artwork's own name with the format in the "Format" selector (current listing + `otherEditions`, labelled with each listing's `productFormat`).
- The note under buy buttons (`DispatchNote`, text from `dispatchNote` in `src/lib/store-facts.ts`) states only the shipping policy's delivery estimate for the visitor's detected region; never claim local production/dispatch or "archival"; why: the owner could not confirm either for every order.
