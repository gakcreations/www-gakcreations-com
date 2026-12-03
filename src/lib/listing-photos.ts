import { z } from "zod";

export const LISTING_PHOTO_BUCKET = "listing-photos";

/** Showroom looks the owner can pick; ids are stored on `listing_photos.look`. */
export const LOOKS = [
  { id: "studio", label: "Clean studio", hint: "Plain soft-white backdrop, like a catalogue photo." },
  { id: "gallery", label: "Gallery wall", hint: "Hanging on a softly lit, warm neutral wall." },
  { id: "room", label: "Styled room", hint: "On the wall of a calm, bright, modern room." },
] as const;

export type LookId = (typeof LOOKS)[number]["id"];
export type Orientation = "landscape" | "portrait" | "square";

export const enhanceRequestSchema = z.object({
  photoId: z.string().uuid(),
  orientation: z.enum(["landscape", "portrait", "square"]),
});

/** Lines the enhance endpoint streams back, one JSON object per line. */
export type EnhanceEvent =
  | { type: "progress"; step: number }
  | { type: "done" }
  | { type: "error"; message: string };

export function orientationOf(width: number, height: number): Orientation {
  const ratio = width / height;
  if (ratio > 1.15) return "landscape";
  if (ratio < 0.87) return "portrait";
  return "square";
}

export function isLookId(value: string): value is LookId {
  return LOOKS.some((look) => look.id === value);
}
