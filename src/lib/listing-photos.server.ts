import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { GatewayError, PaymentRequiredError, RateLimitError, editImageStream } from "@lovable.dev/ai-gateway";
import type { Database } from "@/integrations/supabase/types";
import {
  LISTING_PHOTO_BUCKET,
  isLookId,
  type EnhanceEvent,
  type LookId,
  type Orientation,
} from "./listing-photos";

type Client = SupabaseClient<Database>;
export type StudioOwner = { supabase: Client; userId: string };

/**
 * Resolves the signed-in shop owner from the request's bearer token.
 * Returns a status instead when the caller is not signed in (401) or is
 * signed in without the owner role (403). All later reads and writes go
 * through the returned client, so row-level security applies as that user.
 */
export async function resolveStudioOwner(request: Request): Promise<StudioOwner | 401 | 403> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend is not configured");

  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (token.split(".").length !== 3) return 401;

  const supabase: Client = createClient<Database>(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getClaims(token);
  const userId = data?.claims?.sub;
  if (error || !userId) return 401;

  const { data: isOwner, error: roleError } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (roleError || isOwner !== true) return 403;
  return { supabase, userId };
}

const BASE_PROMPT = [
  "This is a seller's own photo of a product for an online shop listing, usually a framed or unframed art print.",
  "Produce a professional, showroom-quality version of this same photo.",
  "Keep the product itself exactly as it is: the artwork's image, lines, colours, text, signature, proportions, frame and mat must stay identical.",
  "Do not redraw, restyle, crop into, add to or remove anything inside the artwork, and do not add any text, watermark, logo, people or extra products.",
  "Do not add a frame, mat or glass that the photo does not already show, and do not remove one that it does.",
  "Correct the lighting: soft, even, natural daylight with accurate colour and white balance, and no glare, reflections, colour cast or harsh shadows.",
  "Straighten the perspective so the product sits square to the camera and is fully visible with comfortable space around it.",
].join(" ");

const LOOK_PROMPTS: Record<LookId, string> = {
  studio:
    "Replace the background with a clean, seamless soft-white studio backdrop, with only a gentle natural shadow beside the product.",
  gallery:
    "Show the product hanging on a smooth, softly lit gallery wall in a warm neutral tone with a gentle shadow, and nothing else on the wall.",
  room:
    "Show the product hanging on the wall of a calm, bright, contemporary room with a few minimal furnishings softly out of focus, so the product stays the clear subject.",
};

const SIZES: Record<Orientation, string> = {
  landscape: "1536x1024",
  portrait: "1024x1536",
  square: "1024x1024",
};

function decodeBase64(value: string) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function failureMessage(error: unknown) {
  if (error instanceof PaymentRequiredError) return "Your AI credits have run out, so the photo could not be cleaned up.";
  if (error instanceof RateLimitError) return "Too many photos at once. Please wait a minute and try this photo again.";
  return "This photo could not be cleaned up. Please try it again.";
}

/**
 * Cleans up one uploaded listing photo and saves the result next to the
 * original. Yields progress lines so the connection stays alive while the
 * image model works (it can take a minute or more).
 */
export async function* enhanceListingPhoto(
  owner: StudioOwner,
  photoId: string,
  orientation: Orientation,
): AsyncGenerator<EnhanceEvent> {
  const { supabase, userId } = owner;
  const { data: photo, error: rowError } = await supabase
    .from("listing_photos")
    .select("id, look, original_path")
    .eq("id", photoId)
    .maybeSingle();
  if (rowError || !photo) {
    yield { type: "error", message: "That photo could not be found. Please upload it again." };
    return;
  }

  const { data: original, error: downloadError } = await supabase.storage
    .from(LISTING_PHOTO_BUCKET)
    .download(photo.original_path);
  if (downloadError || !original) {
    yield { type: "error", message: "The uploaded photo could not be opened. Please upload it again." };
    return;
  }

  const look: LookId = isLookId(photo.look) ? photo.look : "studio";
  try {
    const events = await editImageStream({
      model: "openai/gpt-image-2.5-sunburst",
      image: new File([original], "listing-photo.jpg", { type: original.type || "image/jpeg" }),
      prompt: `${BASE_PROMPT} ${LOOK_PROMPTS[look]}`,
      size: SIZES[orientation],
      quality: "high",
      output_format: "jpeg",
      partial_images: 2,
    });

    for await (const event of events) {
      if ("error" in event) {
        console.error("[listing-photos] gateway error event", JSON.stringify(event.error));
        yield { type: "error", message: "This photo could not be cleaned up. Please try it again." };
        return;
      }
      if (event.type === "image_edit.partial_image") {
        yield { type: "progress", step: event.partial_image_index + 1 };
        continue;
      }
      if (event.type === "image_edit.completed") {
        const resultPath = `${userId}/${photo.id}/showroom.jpg`;
        const { error: uploadError } = await supabase.storage
          .from(LISTING_PHOTO_BUCKET)
          .upload(resultPath, decodeBase64(event.b64_json), { contentType: "image/jpeg", upsert: true });
        if (uploadError) throw uploadError;
        const { error: updateError } = await supabase
          .from("listing_photos")
          .update({ result_path: resultPath, updated_at: new Date().toISOString() })
          .eq("id", photo.id);
        if (updateError) throw updateError;
        yield { type: "done" };
        return;
      }
    }
    yield { type: "error", message: "This photo could not be cleaned up. Please try it again." };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("[listing-photos] gateway failure", error.code, error.httpStatus, error.ids);
    } else {
      console.error("[listing-photos] failure", error);
    }
    yield { type: "error", message: failureMessage(error) };
  }
}
