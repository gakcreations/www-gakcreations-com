import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, RotateCcw } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { Button } from "@/components/ui/button";
import { artworks, formatFromPrice, getArtwork } from "@/data/artworks";
import { getShopUrl, trackPrintifyClick } from "@/lib/analytics";
import { artworkName, formatLabel } from "@/lib/artwork-display";
import { FromPrice, useCollectorPreferences } from "@/components/CollectorPreferences";
import { CURRENCY_NAMES } from "@/lib/collector-preferences";
import { canonical } from "@/lib/seo";
import { rooms, styles, budgets, type QuizAnswers } from "@/lib/print-quiz";
import { getPrintRecommendations } from "@/lib/print-quiz.functions";

const title = "Find Your Art Print — Room, Style & Budget | GAK Creations";
const description = "Find GAK Creations prints for your room, style and budget. A short quiz matches you with architectural, coastal and colourful artwork from Gerald Allen Knowles.";

export const Route = createFileRoute("/print-quiz")({
  component: PrintQuiz,
  head: () => ({
    meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
    links: canonical("/print-quiz"),
  }),
});

function PrintQuiz() {
  const { currency } = useCollectorPreferences();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const request = useServerFn(getPrintRecommendations);
  const heading = useRef<HTMLHeadingElement>(null);
  const pending = useRef(false);
  const fields = ["room", "style", "budget"] as const;
  const field = fields[step] ?? "room";
  const options = step === 0 ? rooms : step === 1 ? styles : budgets;
  const questions = ["Which room is it for?", "What draws your eye?", "What’s your budget?"];
  const budgetLabels: Record<string, string> = { "50": "Up to $50", "100": "Up to $100", "200": "Up to $200", any: "Any budget" };
  const featured = ["symphony-of-waves", "cathedrale-saint-pierre-saintes", "map-of-dreams-fuerteventura"]
    .map(getArtwork).filter((work) => work !== undefined);
  const matches = result?.flatMap((slug) => {
    const work = artworks.find((artwork) => artwork.slug === slug);
    return work ? [work] : [];
  }) ?? [];

  function move(next: number) {
    setStep(next);
    setError(null);
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function submit() {
    if (pending.current || !answers.room || !answers.style || !answers.budget) return;
    pending.current = true;
    setLoading(true); setError(null);
    try {
      const response = await request({ data: { room: answers.room, style: answers.style, budget: answers.budget } });
      if (response.error) setError(response.error);
      else setResult(response.slugs);
    } catch {
      setError("Your suggestions couldn’t be completed. Please try again or browse the artwork.");
    } finally {
      pending.current = false;
      setLoading(false);
      requestAnimationFrame(() => heading.current?.focus());
    }
  }

  return (
    <div className="min-h-screen bg-paper font-body text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-6 py-12 md:px-12 md:py-16">
        <p className="eyebrow">GAK Creations · A print for your space</p>
        <h1 className="mt-5 font-display text-5xl leading-tight md:text-6xl">{result ? "Your shortlist." : "Find your print."}</h1>
        {result ? (
          <section className="mt-8" aria-label="Recommended prints">
            <h2 ref={heading} tabIndex={-1} className="text-xl outline-none">{answers.room} · {answers.style} · {budgetLabels[answers.budget ?? "any"]}</h2>
            <p className="mt-3 text-sm text-ink-soft">{currency === "USD" ? "Starting prices in USD." : `Starting prices shown in ${CURRENCY_NAMES[currency]} as a guide; the shop charges in US dollars.`} Size, frame, shipping and taxes can change the final total.</p>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {matches.map((work) => (
                <article key={work.slug} className="min-w-0">
                  <Link to="/artwork/$slug" params={{ slug: work.slug }}>
                    <ResponsiveImage src={work.image} alt={work.alt} sizes="(max-width: 768px) 90vw, 340px" className="aspect-square w-full bg-paper-warm object-contain" />
                  </Link>
                  <h3 className="mt-5 font-display text-2xl leading-tight"><Link to="/artwork/$slug" params={{ slug: work.slug }}>{artworkName(work.title)}</Link></h3>
                  <p className="mt-3 text-sm font-medium"><FromPrice of={work} />{formatLabel(work) && <span className="text-ink-soft"> · {formatLabel(work)}</span>}</p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{work.description}</p>
                  {work.shippingNote && <p className="mt-3 text-sm text-ink-soft">{work.shippingNote}</p>}
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Button asChild><a href={getShopUrl(work.slug, work.productPath)} target="_blank" rel="noopener noreferrer" onClick={() => trackPrintifyClick(work)}>Shop this print <ArrowRight /></a></Button>
                    <Button asChild variant="outline"><Link to="/artwork/$slug" params={{ slug: work.slug }}>Details</Link></Button>
                  </div>
                </article>
              ))}
            </div>
            <Button variant="outline" className="mt-12" onClick={() => { setResult(null); move(0); }}><RotateCcw /> Change my choices</Button>
          </section>
        ) : (
          <section className="mt-10 max-w-3xl" aria-label="Print quiz">
            <ol className="mb-10 flex gap-6 border-b border-rule pb-5 text-sm" aria-label="Quiz progress">
              {["Room", "Style", "Budget"].map((label, i) => <li key={label} aria-current={step === i ? "step" : undefined} className={step === i ? "font-semibold" : "text-ink-soft"}>{i < step ? <Check className="mr-1 inline size-4" /> : `${i + 1}. `}{label}</li>)}
            </ol>
            <form onSubmit={(event) => { event.preventDefault(); if (step < 2) move(step + 1); else void submit(); }}>
              <fieldset disabled={loading}>
                <legend className="w-full"><h2 ref={heading} tabIndex={-1} className="font-display text-3xl outline-none">{questions[step]}</h2></legend>
                {step === 2 && <p className="mt-3 text-sm text-ink-soft">Print starting price in USD, before shipping and taxes.</p>}
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {options.map((value) => <label key={value} className={`flex min-h-16 cursor-pointer items-center gap-4 rounded border px-5 py-4 transition-colors ${answers[field] === value ? "border-ink bg-paper-warm" : "border-rule hover:bg-paper-warm"}`}>
                    <input type="radio" name={field} value={value} checked={answers[field] === value} required onChange={() => { setAnswers((previous) => ({ ...previous, [field]: value })); setError(null); }} className="size-4 accent-primary" />
                    <span>{step === 2 ? budgetLabels[value] : value}</span>
                  </label>)}
                </div>
              </fieldset>
              <div className="mt-8 flex items-center justify-between gap-4">
                <Button type="button" variant="ghost" disabled={step === 0 || loading} onClick={() => move(step - 1)}><ArrowLeft /> Back</Button>
                <Button type="submit" disabled={!answers[field] || loading} className="min-w-40">
                  {loading ? <><LoaderCircle className="motion-safe:animate-spin" /> Matching prints…</> : <>{step < 2 ? "Continue" : error ? "Try again" : "Find my prints"}<ArrowRight /></>}
                </Button>
              </div>
              <div aria-live="polite" aria-atomic="true">
                {loading && <p className="mt-5 text-sm text-ink-soft" role="status">Finding prints for your space…</p>}
                {error && <div role="alert" className="mt-6 border-l-2 border-destructive pl-4"><p className="text-sm leading-relaxed">{error}</p><Button asChild variant="link" className="mt-2 px-0"><Link to="/artwork">Browse all artwork <ArrowRight /></Link></Button></div>}
              </div>
            </form>
          </section>
        )}
        {!result && <div className="mt-16 grid grid-cols-3 gap-3 border-t border-rule pt-8 md:gap-6" aria-label="From the collection">
          {featured.map((work) => <figure key={work.slug}><ResponsiveImage src={work.image} alt={work.alt} sizes="(max-width: 768px) 28vw, 330px" className="aspect-square w-full bg-paper-warm object-contain" /><figcaption className="mt-3 text-sm leading-snug text-ink-soft">{artworkName(work.title)}</figcaption></figure>)}
        </div>}
      </main>
      <SiteFooter />
    </div>
  );
}