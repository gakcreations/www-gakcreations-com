/**
 * "View in a Room" maths: everything is in centimetres on a wall drawn above a
 * sideboard of a known width, so a print's size on screen is true to scale.
 */
export const SIDEBOARD_WIDTH_CM = 200;
export const SIDEBOARD_WIDTH_IN = 78;

/** The drawn scene, in centimetres. y runs downward from the top of the wall. */
export const SCENE = {
  width: 360,
  height: 280,
  floorDepth: 28,
  sideboardHeight: 52,
  sideboardLegs: 16,
} as const;

const WALL_HEIGHT = SCENE.height - SCENE.floorDepth;
const SIDEBOARD_TOP = SCENE.sideboardHeight + SCENE.sideboardLegs;
const GAP_ABOVE_SIDEBOARD = 14;
const HANGING_CENTRE = 150;
const HEADROOM = 12;

export type Finish = "paper" | "mounted" | "canvas" | "black" | "white" | "walnut" | "wood";
export type Presentation = { label: string; finish: Finish; canvas: boolean };
export type SizeInches = { width: number; height: number };

/** Reads a shop-listing size such as "12″ × 16″"; null for labels like "11oz". */
export function parseSizeInches(size: string): SizeInches | null {
  const match = /^\s*(\d+(?:\.\d+)?)\s*[″"]\s*[×x]\s*(\d+(?:\.\d+)?)\s*[″"]\s*$/.exec(size);
  if (!match) return null;
  return { width: Number(match[1]), height: Number(match[2]) };
}

/** Turns a size to match the drawing's orientation (listings offer both ways). */
export function orientSize(size: SizeInches, imageIsLandscape: boolean | null): SizeInches {
  if (imageIsLandscape === null || size.width === size.height) return size;
  const sizeIsLandscape = size.width > size.height;
  return sizeIsLandscape === imageIsLandscape ? size : { width: size.height, height: size.width };
}

const FRAME_LABELS = { black: "Black frame", white: "White frame", walnut: "Walnut frame" } as const;
const FRAME_ORDER = ["black", "walnut", "white"] as const;

/**
 * The ways a shop listing is presented, read only from what the listing itself
 * says (its format and feature bullets). A frame colour the listing does not
 * name is never offered; the listing is then simply "Framed", as photographed.
 */
export function presentationOptions(format: string | undefined, features: readonly string[] = []): Presentation[] {
  if (!format || /blanket|mug/i.test(format)) return [];
  const canvas = /canvas/i.test(format);
  const prefix = canvas ? "Canvas, " : "";
  if (/^Framed/i.test(format)) {
    // The format line is the most specific; feature bullets are used only when it names no colour.
    const named = (text: string) => FRAME_ORDER.filter((colour) => new RegExp(`\\b${colour}\\b`, "i").test(text));
    const fromFormat = named(format);
    const colours = fromFormat.length > 0 ? fromFormat : named(features.filter((f) => /frame/i.test(f)).join(" "));
    if (colours.length === 0) {
      return [{ label: canvas ? "Framed canvas" : "Framed", finish: "wood", canvas }];
    }
    return colours.map((colour) => ({
      label: canvas ? `${prefix}${FRAME_LABELS[colour].toLowerCase()}` : FRAME_LABELS[colour],
      finish: colour,
      canvas,
    }));
  }
  if (canvas) return [{ label: "Canvas", finish: "canvas", canvas: true }];
  if (/passepartout|mount/i.test(format)) return [{ label: "Mounted print", finish: "mounted", canvas: false }];
  return [{ label: "Unframed paper", finish: "paper", canvas: false }];
}

/**
 * Where the product sits inside its square shop photo, in thousandths of the
 * photo's side: [x, y, width, height, frame thickness]. Measured by
 * scripts/room-preview/measure-crops.py.
 */
export type PhotoCrop = readonly [number, number, number, number, number];

const SHAPE_TOLERANCE = 0.12;
const shapeGap = (a: number, b: number) => Math.abs(Math.log(a / b));

/**
 * The listed sizes that have the same shape as the photographed product,
 * turned to its orientation. Empty when the photo is not a clean product shot
 * (it fills the whole square) or no size matches, so no preview is offered.
 */
export function sizesMatchingPhoto(crop: PhotoCrop | undefined, sizes: readonly string[]): SizeInches[] {
  if (!crop) return [];
  const [, , w, h] = crop;
  if (w <= 0 || h <= 0 || (w >= 990 && h >= 990)) return [];
  const shape = w / h;
  const landscape = shape > 1.02 ? true : shape < 0.98 ? false : null;
  return sizes.flatMap((label) => {
    const parsed = parseSizeInches(label);
    if (!parsed) return [];
    const size = orientSize(parsed, landscape);
    return shapeGap(size.width / size.height, shape) <= SHAPE_TOLERANCE ? [size] : [];
  });
}

export type Placement = { x: number; y: number; width: number; height: number };

/**
 * Where the piece hangs in the scene, in centimetres: centred over the
 * sideboard at eye level, lifted when a tall piece would touch the sideboard.
 */
export function placeOnWall(size: SizeInches): Placement {
  const width = size.width * 2.54;
  const height = size.height * 2.54;
  const lowest = SIDEBOARD_TOP + GAP_ABOVE_SIDEBOARD;
  let bottom = Math.max(lowest, HANGING_CENTRE - height / 2);
  if (bottom + height > WALL_HEIGHT - HEADROOM) {
    bottom = Math.max(SIDEBOARD_TOP + 4, WALL_HEIGHT - HEADROOM - height);
  }
  return { x: (SCENE.width - width) / 2, y: WALL_HEIGHT - bottom - height, width, height };
}

/** Index of the size whose area is closest to the given one. */
export function closestSizeIndex(sizes: readonly SizeInches[], target: SizeInches): number {
  let best = 0;
  let bestGap = Infinity;
  sizes.forEach((s, i) => {
    const gap = Math.abs(s.width * s.height - target.width * target.height);
    if (gap < bestGap) {
      best = i;
      bestGap = gap;
    }
  });
  return best;
}
