import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { enhanceRequestSchema } from "@/lib/listing-photos";

// Streams one JSON line per step so a slow image edit never looks like a
// stalled request. Owner-only: the caller's bearer token is checked here,
// not just on the page.
export const Route = createFileRoute("/api/studio/enhance")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { resolveStudioOwner, enhanceListingPhoto } = await import("@/lib/listing-photos.server");
        const owner = await resolveStudioOwner(request);
        if (owner === 401) return Response.json({ error: "Please sign in." }, { status: 401 });
        if (owner === 403) return Response.json({ error: "Only the shop owner can use this." }, { status: 403 });

        const parsed = enhanceRequestSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });

        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              for await (const event of enhanceListingPhoto(owner, parsed.data.photoId, parsed.data.orientation)) {
                controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
              }
            } finally {
              controller.close();
            }
          },
        });
        return new Response(body, {
          headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
        });
      },
    },
  },
});
