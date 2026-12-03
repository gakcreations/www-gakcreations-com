import { useMemo, useRef, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteChrome";
import { Button } from "@/components/ui/button";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { artworks, type Artwork } from "@/data/artworks";
import { imageManifest } from "@/lib/image-manifest";
import {
  LISTING_PHOTO_BUCKET,
  LOOKS,
  orientationOf,
  type EnhanceEvent,
  type LookId,
  type Orientation,
} from "@/lib/listing-photos";

export const Route = createFileRoute("/_authenticated/photo-studio")({
  head: () => ({
    meta: [
      { title: "Photo studio | GAK Creations" },
      { name: "description", content: "Private tool for tidying up GAK Creations listing photos." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PhotoStudioPage,
});

const MAX_FILES = 6;
const MAX_EDGE = 2048;
const PICKER_LIMIT = 12;

/** Largest web copy of a picture already on the site. */
async function fetchSitePicture(work: Artwork): Promise<Blob> {
  const best = imageManifest[work.image]?.variants.at(-1)?.jpg ?? work.image;
  const response = await fetch(encodeURI(best));
  if (!response.ok) throw new Error("That website picture could not be opened.");
  return response.blob();
}

type QueueItem = { key: string; name: string; status: "waiting" | "uploading" | "working" | "done" | "failed"; note?: string };

type Photo = {
  id: string;
  listingName: string;
  look: string;
  createdAt: string;
  originalUrl: string | null;
  resultUrl: string | null;
  downloadUrl: string | null;
  paths: string[];
};

/** Shrinks a phone photo to a sensible upload size and reports its shape. */
async function prepareFile(file: Blob): Promise<{ blob: Blob; orientation: Orientation }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  if (!blob) throw new Error("no blob");
  return { blob, orientation: orientationOf(width, height) };
}

function fileSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "listing-photo";
}

async function runEnhance(photoId: string, orientation: Orientation, onProgress: (step: number) => void) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in again.");
  const response = await fetch("/api/studio/enhance", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ photoId, orientation }),
  });
  if (!response.ok || !response.body) {
    const body: unknown = await response.json().catch(() => null);
    const message = body && typeof body === "object" && "error" in body && typeof body.error === "string" ? body.error : null;
    throw new Error(message ?? "This photo could not be cleaned up. Please try it again.");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;
  for (;;) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const event = JSON.parse(line) as EnhanceEvent;
      if (event.type === "progress") onProgress(event.step);
      else if (event.type === "error") throw new Error(event.message);
      else finished = true;
    }
    if (done) break;
  }
  if (!finished) throw new Error("This photo could not be cleaned up. Please try it again.");
}

async function loadPhotos(): Promise<Photo[]> {
  const { data: rows, error } = await supabase
    .from("listing_photos")
    .select("id, listing_name, look, created_at, original_path, result_path")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  const paths = rows.flatMap((row) => (row.result_path ? [row.original_path, row.result_path] : [row.original_path]));
  const urls = new Map<string, string>();
  if (paths.length > 0) {
    const { data: signed } = await supabase.storage.from(LISTING_PHOTO_BUCKET).createSignedUrls(paths, 3600);
    for (const entry of signed ?? []) if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
  }
  return rows.map((row) => {
    const resultUrl = row.result_path ? urls.get(row.result_path) ?? null : null;
    const fileName = `${fileSlug(row.listing_name)}-${row.look}.jpg`;
    return {
      id: row.id,
      listingName: row.listing_name,
      look: row.look,
      createdAt: row.created_at,
      originalUrl: urls.get(row.original_path) ?? null,
      resultUrl,
      downloadUrl: resultUrl ? `${resultUrl}&download=${encodeURIComponent(fileName)}` : null,
      paths: row.result_path ? [row.original_path, row.result_path] : [row.original_path],
    };
  });
}

function PhotoStudioPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [listingName, setListingName] = useState("");
  const [look, setLook] = useState<LookId>("studio");
  const [files, setFiles] = useState<File[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const pickerMatches = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return artworks.filter((work) => {
      const text = `${work.title} ${work.place}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [search]);
  const total = files.length + picked.length;

  function togglePicked(slug: string) {
    setFormError(null);
    setPicked((current) => {
      if (current.includes(slug)) return current.filter((value) => value !== slug);
      if (current.length + files.length >= MAX_FILES) {
        setFormError(`You can clean up ${MAX_FILES} photos at a time.`);
        return current;
      }
      return [...current, slug];
    });
  }
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [running, setRunning] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyPhoto, setBusyPhoto] = useState<string | null>(null);

  const ownerQuery = useQuery({
    queryKey: ["studio-owner", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin");
      if (error) throw error;
      return data.length > 0;
    },
  });
  const isOwner = ownerQuery.data === true;
  const photosQuery = useQuery({ queryKey: ["listing-photos", user.id], queryFn: loadPhotos, enabled: isOwner });

  function patch(key: string, change: Partial<QueueItem>) {
    setQueue((items) => items.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (running) return;
    if (total === 0) {
      setFormError("Choose at least one photo first.");
      return;
    }
    setFormError(null);
    setRunning(true);
    const stamp = Date.now();
    const batch = [
      ...artworks
        .filter((work) => picked.includes(work.slug))
        .map((work) => ({ key: `${stamp}-${work.slug}`, name: work.title, listing: work.title, open: () => fetchSitePicture(work) })),
      ...files.map((file, index) => ({ key: `${stamp}-${index}`, name: file.name, listing: listingName.trim(), open: async (): Promise<Blob> => file })),
    ].slice(0, MAX_FILES);
    setQueue(batch.map(({ key, name }) => ({ key, name, status: "waiting" })));

    for (const { key, listing, open } of batch) {
      try {
        patch(key, { status: "uploading" });
        const { blob, orientation } = await prepareFile(await open());
        const id = crypto.randomUUID();
        const originalPath = `${user.id}/${id}/original.jpg`;
        const upload = await supabase.storage.from(LISTING_PHOTO_BUCKET).upload(originalPath, blob, { contentType: "image/jpeg" });
        if (upload.error) throw new Error("The photo could not be uploaded. Please try again.");
        const insert = await supabase.from("listing_photos").insert({ id, listing_name: listing, look, original_path: originalPath });
        if (insert.error) throw new Error("The photo could not be saved. Please try again.");
        patch(key, { status: "working" });
        await runEnhance(id, orientation, (step) => patch(key, { note: `Step ${step} of 3` }));
        patch(key, { status: "done" });
      } catch (error) {
        patch(key, { status: "failed", note: error instanceof Error ? error.message : "Something went wrong." });
      }
      await queryClient.invalidateQueries({ queryKey: ["listing-photos", user.id] });
    }
    setFiles([]);
    setPicked([]);
    if (fileInput.current) fileInput.current.value = "";
    setRunning(false);
  }

  async function retry(photo: Photo) {
    if (!photo.originalUrl) return;
    setBusyPhoto(photo.id);
    try {
      const image = new Image();
      image.src = photo.originalUrl;
      await image.decode();
      await runEnhance(photo.id, orientationOf(image.naturalWidth, image.naturalHeight), () => {});
      setFormError(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Something went wrong.");
    }
    await queryClient.invalidateQueries({ queryKey: ["listing-photos", user.id] });
    setBusyPhoto(null);
  }

  async function remove(photo: Photo) {
    setBusyPhoto(photo.id);
    await supabase.storage.from(LISTING_PHOTO_BUCKET).remove(photo.paths);
    await supabase.from("listing_photos").delete().eq("id", photo.id);
    await queryClient.invalidateQueries({ queryKey: ["listing-photos", user.id] });
    setBusyPhoto(null);
  }

  const statusText: Record<QueueItem["status"], string> = {
    waiting: "Waiting",
    uploading: "Uploading…",
    working: "Cleaning up — this takes about a minute…",
    done: "Finished",
    failed: "Not finished",
  };

  return (
    <div className="min-h-screen bg-paper font-body text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-6 py-12 md:px-12 md:py-16">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <p className="eyebrow">GAK Creations · Owner area</p>
          <p className="text-sm text-ink-soft">
            {user.email} · <button type="button" className="underline underline-offset-4" onClick={() => void signOut()}>Sign out</button>
          </p>
        </div>
        <h1 className="mt-5 font-display text-5xl leading-tight md:text-6xl">Photo studio.</h1>

        {ownerQuery.isPending ? (
          <p className="mt-8 text-ink-soft">Checking your access…</p>
        ) : !isOwner ? (
          <p className="mt-8 max-w-xl leading-relaxed text-ink-soft" role="status">
            This page is only for the shop owner, and this account hasn’t been given access yet.
          </p>
        ) : (
          <>
            <p className="mt-5 max-w-2xl leading-relaxed text-ink-soft">
              Pick pictures already on your website or upload your own photos. AI evens out the lighting and swaps the background for a showroom look, then you download the result.
            </p>

            <form onSubmit={(event) => void submit(event)} className="mt-10 max-w-3xl">
              <fieldset disabled={running} className="space-y-8">
                <div>
                  <label htmlFor="site-picture-search" className="block text-sm font-medium">Pictures already on your website</label>
                  <input
                    id="site-picture-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by name or place, e.g. Bahamas"
                    className="mt-2 w-full rounded border border-rule bg-transparent px-4 py-3"
                  />
                  <p className="mt-2 text-sm text-ink-soft" aria-live="polite">
                    {pickerMatches.length === 0
                      ? "No pictures match that search."
                      : pickerMatches.length > PICKER_LIMIT
                        ? `Showing ${PICKER_LIMIT} of ${pickerMatches.length} — search to narrow it down.`
                        : `${pickerMatches.length} ${pickerMatches.length === 1 ? "picture" : "pictures"}`}
                    {picked.length > 0 ? ` · ${picked.length} chosen` : ""}
                  </p>
                  <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {pickerMatches.slice(0, PICKER_LIMIT).map((work) => {
                      const chosen = picked.includes(work.slug);
                      return (
                        <li key={work.slug} className="min-w-0">
                          <button
                            type="button"
                            aria-pressed={chosen}
                            onClick={() => togglePicked(work.slug)}
                            className={`block w-full rounded border p-2 text-left transition-colors ${chosen ? "border-ink bg-paper-warm" : "border-rule hover:bg-paper-warm"}`}
                          >
                            <ResponsiveImage src={work.image} alt="" sizes="160px" loading="lazy" className="aspect-square w-full bg-paper-warm object-contain" />
                            <span className="mt-2 block truncate text-sm">{work.title}</span>
                            <span className="block text-xs text-ink-soft">{chosen ? "Chosen" : "Tap to choose"}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div>
                  <label htmlFor="listing-name" className="block text-sm font-medium">Listing name for uploaded photos (optional)</label>
                  <input
                    id="listing-name"
                    value={listingName}
                    maxLength={120}
                    onChange={(event) => setListingName(event.target.value)}
                    placeholder="e.g. Erosion Gate, Fuerteventura"
                    className="mt-2 w-full rounded border border-rule bg-transparent px-4 py-3"
                  />
                </div>

                <div role="radiogroup" aria-label="Showroom look">
                  <p className="text-sm font-medium">Showroom look</p>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {LOOKS.map((option) => (
                      <label key={option.id} className={`flex cursor-pointer gap-3 rounded border px-4 py-4 transition-colors ${look === option.id ? "border-ink bg-paper-warm" : "border-rule hover:bg-paper-warm"}`}>
                        <input type="radio" name="look" value={option.id} checked={look === option.id} onChange={() => setLook(option.id)} className="mt-1 size-4 accent-primary" />
                        <span>
                          <span className="block font-medium">{option.label}</span>
                          <span className="mt-1 block text-sm text-ink-soft">{option.hint}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="listing-files" className="block text-sm font-medium">Or upload your own photos</label>
                  <input
                    id="listing-files"
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(event) => {
                      const chosen = Array.from(event.target.files ?? []);
                      const room = Math.max(0, MAX_FILES - picked.length);
                      setFiles(chosen.slice(0, room));
                      setFormError(chosen.length > room ? `You can clean up ${MAX_FILES} photos at a time, so only the first ${room} uploaded will be used.` : null);
                    }}
                    className="mt-2 block w-full rounded border border-dashed border-rule px-4 py-6 text-sm file:mr-4 file:rounded file:border-0 file:bg-ink file:px-4 file:py-2 file:text-paper"
                  />
                </div>
              </fieldset>

              {formError && <p role="alert" className="mt-5 text-sm text-destructive">{formError}</p>}
              <Button type="submit" className="mt-8" disabled={running}>
                {running ? <><Loader2 className="animate-spin" /> Working…</> : total > 1 ? `Clean up ${total} photos` : "Clean up photo"}
              </Button>
            </form>

            {queue.length > 0 && (
              <ul className="mt-8 max-w-3xl divide-y divide-rule border-y border-rule text-sm" aria-live="polite" aria-label="Progress">
                {queue.map((item) => (
                  <li key={item.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-3">
                    <span className="truncate">{item.name}</span>
                    <span className={item.status === "failed" ? "text-destructive" : "text-ink-soft"}>
                      {statusText[item.status]}{item.note && (item.status === "working" || item.status === "failed") ? ` · ${item.note}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <section className="mt-16" aria-labelledby="your-photos">
              <h2 id="your-photos" className="font-display text-3xl">Your photos</h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
                Before using a photo, compare it with your original: the artwork itself should look exactly the same. If anything in it changed, try again or use another look.
              </p>
              {photosQuery.isPending ? (
                <p className="mt-6 text-ink-soft">Loading your photos…</p>
              ) : photosQuery.isError ? (
                <p className="mt-6 text-destructive" role="alert">Your photos couldn’t be loaded. Please refresh the page.</p>
              ) : photosQuery.data.length === 0 ? (
                <p className="mt-6 text-ink-soft">Nothing here yet. Your cleaned-up photos will appear here.</p>
              ) : (
                <ul className="mt-8 grid gap-10 lg:grid-cols-2">
                  {photosQuery.data.map((photo) => (
                    <li key={photo.id} className="min-w-0">
                      <div className="grid grid-cols-2 gap-3">
                        <figure className="min-w-0">
                          {photo.originalUrl && <img src={photo.originalUrl} alt={`Original photo${photo.listingName ? ` of ${photo.listingName}` : ""}`} loading="lazy" className="aspect-square w-full bg-paper-warm object-contain" />}
                          <figcaption className="mt-2 text-xs uppercase tracking-widest text-ink-soft">Before</figcaption>
                        </figure>
                        <figure className="min-w-0">
                          {photo.resultUrl ? (
                            <img src={photo.resultUrl} alt={`Showroom version${photo.listingName ? ` of ${photo.listingName}` : ""}`} loading="lazy" className="aspect-square w-full bg-paper-warm object-contain" />
                          ) : (
                            <div className="flex aspect-square w-full items-center justify-center bg-paper-warm px-4 text-center text-sm text-ink-soft">
                              {busyPhoto === photo.id ? "Cleaning up…" : "Not finished"}
                            </div>
                          )}
                          <figcaption className="mt-2 text-xs uppercase tracking-widest text-ink-soft">After</figcaption>
                        </figure>
                      </div>
                      <p className="mt-4 truncate font-display text-xl">{photo.listingName || "Untitled listing"}</p>
                      <p className="text-sm text-ink-soft">
                        {LOOKS.find((option) => option.id === photo.look)?.label ?? "Clean studio"} · {new Date(photo.createdAt).toLocaleDateString()}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        {photo.downloadUrl && (
                          <Button asChild size="sm"><a href={photo.downloadUrl}><Download /> Download</a></Button>
                        )}
                        <Button size="sm" variant="outline" disabled={busyPhoto !== null || running} onClick={() => void retry(photo)}>
                          {busyPhoto === photo.id ? <Loader2 className="animate-spin" /> : <RotateCcw />} Try again
                        </Button>
                        <Button size="sm" variant="ghost" disabled={busyPhoto !== null || running} onClick={() => void remove(photo)}>
                          <Trash2 /> Delete
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
