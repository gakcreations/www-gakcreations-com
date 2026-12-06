import { useId, useMemo, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import type { Artwork } from "@/data/artworks";
import crops from "@/data/room-crops.json";
import { imageManifest } from "@/lib/image-manifest";
import { useCollectorPreferences } from "@/components/CollectorPreferences";
import { formatDimensions } from "@/lib/collector-preferences";
import { PRODUCTION_DAYS } from "@/lib/store-facts";
import {
  SCENE,
  SIDEBOARD_WIDTH_CM,
  SIDEBOARD_WIDTH_IN,
  closestSizeIndex,
  placeOnWall,
  presentationOptions,
  sizesMatchingPhoto,
  type Finish,
  type PhotoCrop,
  type SizeInches,
} from "@/lib/room-preview";

type RoomOption = {
  key: string;
  label: string;
  finish: Finish;
  /** Frame colours are drawn over the photo only when the listing offers a choice. */
  recolour: boolean;
  listing: Pick<Artwork, "slug" | "image" | "productFormat">;
  crop: PhotoCrop;
  sizes: SizeInches[];
};

const photoCrops = crops as unknown as Record<string, PhotoCrop>;

const FRAME_COLOURS: Partial<Record<Finish, string>> = {
  black: "var(--frame-black)",
  white: "var(--frame-white)",
  walnut: "var(--frame-walnut)",
};

/** Every way this drawing can be previewed: this listing first, then its other editions. */
export function roomOptions(artwork: Artwork, editions: readonly Artwork[]): RoomOption[] {
  const seen = new Set<string>();
  return [artwork, ...editions].flatMap((listing) => {
    if (!listing.productPath) return [];
    const photo = /\/printify\/(.+)\.jpg$/.exec(listing.image)?.[1];
    const crop = photo ? photoCrops[photo] : undefined;
    const sizes = sizesMatchingPhoto(crop, listing.listingSizes ?? []);
    if (!crop || sizes.length === 0) return [];
    const presentations = presentationOptions(listing.productFormat, listing.listingFeatures);
    return presentations.flatMap((p) => {
      if (seen.has(p.label)) return [];
      seen.add(p.label);
      return [{
        key: `${listing.slug}:${p.finish}`,
        label: p.label,
        finish: p.finish,
        recolour: presentations.length > 1,
        listing,
        crop,
        sizes,
      }];
    });
  });
}

const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;
const chip = (active: boolean) =>
  `border px-3 py-2 text-[0.65rem] uppercase tracking-[0.18em] transition ${
    active ? "border-ink bg-ink text-paper" : "border-ink/25 text-ink-soft hover:border-ink hover:text-ink"
  }`;

function RoomView({ artwork, options }: { artwork: Artwork; options: RoomOption[] }) {
  const { unit } = useCollectorPreferences();
  const [optionKey, setOptionKey] = useState(options[0]?.key);
  const option = options.find((o) => o.key === optionKey) ?? options[0];
  const [sizeIndex, setSizeIndex] = useState(() => Math.floor(((option?.sizes.length ?? 1) - 1) / 2));
  const size = option?.sizes[Math.min(sizeIndex, (option?.sizes.length ?? 1) - 1)];

  const placed = useMemo(() => (size ? placeOnWall(size) : null), [size]);
  if (!option || !size || !placed) return null;

  const chooseOption = (next: RoomOption) => {
    setOptionKey(next.key);
    setSizeIndex(closestSizeIndex(next.sizes, size));
  };

  const [cx, cy, cw, ch, frame] = option.crop;
  const manifest = imageManifest[option.listing.image];
  const photoSrc = manifest?.variants.find((v) => v.w >= 800)?.webp ?? option.listing.image;
  const frameColour = option.recolour ? FRAME_COLOURS[option.finish] : undefined;
  // Slightly wider than the photographed frame so none of it shows through.
  const frameX = frame > 0 ? frame / cw + 0.006 : 0.05;
  const frameY = frameX * (placed.width / placed.height);

  const wallBottom = SCENE.height - SCENE.floorDepth;
  const sideboardX = (SCENE.width - SIDEBOARD_WIDTH_CM) / 2;
  const sideboardY = wallBottom - SCENE.sideboardLegs - SCENE.sideboardHeight;
  const sizeText = formatDimensions(size.width, size.height, unit);
  const widthText = sizeText.split(" × ")[0] ?? "";
  const heightText = (sizeText.split(" × ")[1] ?? "").replace(/ (in|cm)$/, "");
  const unitText = unit === "cm" ? "cm" : "in";
  const sideboardText = unit === "cm" ? `${SIDEBOARD_WIDTH_CM} cm` : `${SIDEBOARD_WIDTH_IN} in`;
  const dimX = placed.x + placed.width + 7;
  const dimY = placed.y - 7;
  const isOtherListing = option.listing.slug !== artwork.slug;

  return (
    <div>
      <div
        className="relative w-full overflow-hidden"
        style={{ aspectRatio: `${SCENE.width} / ${SCENE.height}` }}
        role="img"
        aria-label={`${artwork.title} at ${sizeText}, ${option.label.toLowerCase()}, shown to scale on a wall above a ${sideboardText} wide sideboard`}
      >
        <svg viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="room-light" cx="0.3" cy="0.25" r="0.9">
              <stop offset="0" stopColor="var(--room-wall-light)" />
              <stop offset="1" stopColor="var(--room-wall)" />
            </radialGradient>
          </defs>
          <rect width={SCENE.width} height={wallBottom} fill="url(#room-light)" />
          <rect y={wallBottom - 7} width={SCENE.width} height={7} fill="var(--room-skirting)" />
          <rect y={wallBottom} width={SCENE.width} height={SCENE.floorDepth} fill="var(--room-floor)" />
          <ellipse cx={SCENE.width / 2} cy={wallBottom + 3} rx={SIDEBOARD_WIDTH_CM / 2 + 6} ry={4} fill="var(--room-shadow)" />
          {/* Sideboard, 200 cm wide */}
          {[14, SIDEBOARD_WIDTH_CM - 17].map((dx) => (
            <rect key={dx} x={sideboardX + dx} y={wallBottom - SCENE.sideboardLegs} width={3} height={SCENE.sideboardLegs} fill="var(--room-sideboard-shade)" />
          ))}
          <rect x={sideboardX} y={sideboardY} width={SIDEBOARD_WIDTH_CM} height={SCENE.sideboardHeight} fill="var(--room-sideboard)" />
          <rect x={sideboardX} y={sideboardY} width={SIDEBOARD_WIDTH_CM} height={3} fill="var(--room-sideboard-shade)" />
          {[1, 2, 3].map((i) => (
            <line key={i} x1={sideboardX + (SIDEBOARD_WIDTH_CM / 4) * i} x2={sideboardX + (SIDEBOARD_WIDTH_CM / 4) * i} y1={sideboardY + 3} y2={sideboardY + SCENE.sideboardHeight} stroke="var(--room-sideboard-shade)" strokeWidth={0.6} />
          ))}
          {/* A vase and two books, for a sense of scale */}
          <path d={`M${sideboardX + 13} ${sideboardY} c-5 -6 -4 -13 1 -16 l0 -5 l5 0 l0 5 c5 3 6 10 1 16 z`} fill="var(--room-object)" />
          <rect x={sideboardX + SIDEBOARD_WIDTH_CM - 34} y={sideboardY - 3} width={24} height={3} fill="var(--room-object)" />
          <rect x={sideboardX + SIDEBOARD_WIDTH_CM - 32} y={sideboardY - 6} width={20} height={3} fill="var(--room-sideboard-shade)" />
        </svg>

        <div
          className="absolute overflow-hidden transition-all duration-500 ease-out motion-reduce:transition-none"
          style={{
            left: pct(placed.x / SCENE.width),
            top: pct(placed.y / SCENE.height),
            width: pct(placed.width / SCENE.width),
            height: pct(placed.height / SCENE.height),
            boxShadow: "0 0.5em 1.2em -0.3em var(--room-shadow), 0 0.1em 0.2em var(--room-shadow)",
          }}
        >
          <img
            src={photoSrc}
            alt=""
            decoding="async"
            className="absolute max-w-none"
            style={{
              width: pct(1000 / cw),
              height: pct(1000 / ch),
              left: pct(-cx / cw),
              top: pct(-cy / ch),
            }}
          />
          {frameColour && (
            <div
              data-testid="room-frame"
              className="absolute inset-0"
              style={{
                // CSS borders cannot be percentages, so the four sides are painted as bands.
                background: (["top", "bottom"] as const)
                  .map((side) => `linear-gradient(${frameColour}, ${frameColour}) ${side} / 100% ${pct(frameY)} no-repeat`)
                  .concat((["left", "right"] as const).map((side) => `linear-gradient(${frameColour}, ${frameColour}) ${side} / ${pct(frameX)} 100% no-repeat`))
                  .join(", "),
                boxShadow: "inset 0 0 0 1px var(--room-shadow)",
              }}
            />
          )}
        </div>

        {/* Dimension lines */}
        <svg viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} className="pointer-events-none absolute inset-0 h-full w-full text-ink-soft" aria-hidden="true">
          <g stroke="currentColor" strokeWidth={0.45} fill="none" opacity={0.75}>
            <path d={`M${placed.x} ${dimY} H${placed.x + placed.width} M${placed.x} ${dimY - 2.5} v5 M${placed.x + placed.width} ${dimY - 2.5} v5`} />
            <path d={`M${dimX} ${placed.y} V${placed.y + placed.height} M${dimX - 2.5} ${placed.y} h5 M${dimX - 2.5} ${placed.y + placed.height} h5`} />
            <path d={`M${sideboardX} ${wallBottom + 12} H${sideboardX + SIDEBOARD_WIDTH_CM} M${sideboardX} ${wallBottom + 9.5} v5 M${sideboardX + SIDEBOARD_WIDTH_CM} ${wallBottom + 9.5} v5`} />
          </g>
          <g fill="currentColor" fontSize={6.5} className="hidden font-body sm:block" style={{ letterSpacing: "0.08em" }}>
            <text x={placed.x + placed.width / 2} y={dimY - 3} textAnchor="middle">{widthText} {unitText.toUpperCase()}</text>
            <text x={dimX + 4} y={placed.y + placed.height / 2 + 2}>{heightText} {unitText.toUpperCase()}</text>
            <text x={SCENE.width / 2} y={wallBottom + 22} textAnchor="middle">SIDEBOARD {sideboardText.toUpperCase()}</text>
          </g>
        </svg>
      </div>

      <p className="mt-4 text-[0.7rem] uppercase tracking-[0.2em] text-ink" data-testid="room-callout">
        {sizeText} · {option.label} <span className="text-ink-soft">· above a {sideboardText} sideboard</span>
      </p>
      <p className="mt-2 text-xs leading-relaxed text-ink-soft">
        Shown to scale as a guide, using the shop&rsquo;s own product photo. Made to order in {PRODUCTION_DAYS}.
      </p>

      {options.length > 1 && (
        <fieldset className="mt-6">
          <legend className="text-[0.65rem] uppercase tracking-[0.25em] text-ink-soft">Presentation</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {options.map((o) => (
              <button key={o.key} type="button" aria-pressed={o.key === option.key} onClick={() => chooseOption(o)} className={chip(o.key === option.key)}>
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset className="mt-6">
        <legend className="text-[0.65rem] uppercase tracking-[0.25em] text-ink-soft">Size</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {option.sizes.map((s, i) => (
            <button key={`${s.width}x${s.height}`} type="button" aria-pressed={s === size} onClick={() => setSizeIndex(i)} className={chip(s === size)}>
              {formatDimensions(s.width, s.height, unit)}
            </button>
          ))}
        </div>
      </fieldset>
      {isOtherListing && (
        <p className="mt-5 text-sm text-ink-soft">
          This presentation is a separate listing:{" "}
          <Link to="/artwork/$slug" params={{ slug: option.listing.slug }} className="text-ink underline underline-offset-4">
            {option.listing.productFormat ?? "see this edition"} →
          </Link>
        </p>
      )}
    </div>
  );
}

const tabClass = (active: boolean) =>
  `-mb-px border-b-2 px-1 pb-3 text-[0.7rem] uppercase tracking-[0.22em] transition ${
    active ? "border-ink text-ink" : "border-transparent text-ink-soft hover:text-ink"
  }`;

/**
 * The artwork image with an "Artwork" / "View in a Room" switch. Listings that
 * cannot be shown to scale (no clean product photo or no sizes) show the image alone.
 */
export function ArtworkViewer({ artwork, editions, children }: { artwork: Artwork; editions: readonly Artwork[]; children: ReactNode }) {
  const options = useMemo(() => roomOptions(artwork, editions), [artwork, editions]);
  const [tab, setTab] = useState<"artwork" | "room">("artwork");
  const id = useId();
  // A listed product needs a preview of its own (a mug page must not show a framed print);
  // an unlisted drawing borrows the previews of its shop editions.
  const hasOwn = options.some((o) => o.listing.slug === artwork.slug);
  if (options.length === 0 || (artwork.productPath && !hasOwn)) return <>{children}</>;
  const tabs = [
    { key: "artwork", label: "Artwork" },
    { key: "room", label: "View in a Room" },
  ] as const;
  return (
    <div>
      <div role="tablist" aria-label="Artwork views" className="mb-6 flex gap-8 border-b border-ink/15">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`${id}-tab-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`${id}-panel-${t.key}`}
            onClick={() => setTab(t.key)}
            className={tabClass(tab === t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel-artwork`} aria-labelledby={`${id}-tab-artwork`} hidden={tab !== "artwork"}>
        {children}
      </div>
      {tab === "room" && (
        <div role="tabpanel" id={`${id}-panel-room`} aria-labelledby={`${id}-tab-room`}>
          <RoomView key={artwork.slug} artwork={artwork} options={options} />
        </div>
      )}
    </div>
  );
}
