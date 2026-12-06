import { Link } from "@tanstack/react-router";
import { SHOP_URL, LOGO_PATH, CONTACT_EMAIL, PINTEREST_URL } from "@/lib/seo";
import { collections } from "@/data/collections";
import { ResponsiveImage, handleImageError } from "@/components/ResponsiveImage";
import { CollectorPreferencesSwitcher } from "@/components/CollectorPreferences";

export { handleImageError };

export function SiteHeader() {
  return (
    <header className="border-b border-ink/15">
      {/* Fixed-height strip, so the switcher never wraps the nav row below. */}
      <div className="border-b border-ink/10">
        <div className="mx-auto flex h-9 max-w-[1400px] items-center justify-end px-6 md:px-12">
          <CollectorPreferencesSwitcher />
        </div>
      </div>
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-6 py-5 md:px-12">
        <Link to="/" className="flex items-center gap-3" aria-label="GAK Creations — home">
          <ResponsiveImage
            src={LOGO_PATH}
            alt="GAK Creations logo"
            sizes="120px"
            width={120}
            height={40}
            className="h-9 w-auto md:h-10"
            onError={handleImageError}
          />
          <span className="font-display text-xl tracking-wide md:text-2xl">
            GAK <span className="italic font-light">Creations</span>
          </span>
        </Link>
        {/* One non-wrapping row (scrolls sideways on small screens) so the header
            keeps the same height when the web font loads — wrapping caused the
            whole page to jump. */}
        <nav
          aria-label="Primary"
          className="-mx-6 flex w-[calc(100%+3rem)] flex-nowrap items-center gap-5 overflow-x-auto whitespace-nowrap px-6 pb-1 md:-mx-12 md:w-[calc(100%+6rem)] md:gap-7 md:px-12 lg:mx-0 lg:w-auto lg:overflow-visible lg:px-0 lg:pb-0"
        >
          <Link to="/collections" className="eyebrow hover:text-ink">
            Collections
          </Link>
          <Link to="/artwork" className="eyebrow hover:text-ink">
            Artwork
          </Link>
          <Link to="/print-quiz" className="eyebrow hover:text-ink">
            Find My Print
          </Link>
          <Link to="/architectural-art-prints" className="eyebrow hover:text-ink">
            Buying Guide
          </Link>
          <Link to="/journal" className="eyebrow hover:text-ink">
            Journal
          </Link>
          <Link to="/about" className="eyebrow hover:text-ink">
            About
          </Link>


          <a
            href={SHOP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="eyebrow order-first font-semibold text-ink hover:text-ink-soft lg:order-none"
          >
            Shop →
          </a>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-10 px-6 py-16 md:grid-cols-12 md:px-12">
        <div className="md:col-span-4">
          <div className="flex items-center gap-4">
            <ResponsiveImage
              src={LOGO_PATH}
              alt="GAK Creations logo"
            sizes="120px"
              width={120}
              height={48}
              className="h-12 w-auto invert"
              onError={handleImageError}
            />
            <p className="font-display text-3xl md:text-4xl">
              GAK <em className="font-light">Creations</em>
            </p>
          </div>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-paper/60">
            The ongoing archive of Gerald Allen Knowles — architecture, art, and lived experience,
            printed on paper.
          </p>
          <p className="mt-6 text-sm text-paper/70">
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-paper">
              {CONTACT_EMAIL}
            </a>
          </p>
          <p className="mt-3 text-sm text-paper/70">
            <a
              href={PINTEREST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-paper"
            >
              Pinterest — @gakcreations
            </a>
          </p>
        </div>

        <nav className="md:col-span-3" aria-label="Collections">
          <p className="text-[0.65rem] uppercase tracking-[0.28em] text-paper/50">Collections</p>
          <ul className="mt-5 space-y-3 text-sm">
            {collections.map((c) => (
              <li key={c.slug}>
                <Link
                  to="/collections/$slug"
                  params={{ slug: c.slug }}
                  className="hover:text-paper/70"
                >
                  {c.name} art prints
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="md:col-span-2" aria-label="Journal">
          <p className="text-[0.65rem] uppercase tracking-[0.28em] text-paper/50">Elsewhere</p>
          <ul className="mt-5 space-y-3 text-sm">
            <li>
              <Link to="/artwork" className="hover:text-paper/70">
                Artwork Archive
              </Link>
            </li>
            <li>
              <Link to="/journal" className="hover:text-paper/70">
                Studio Journal
              </Link>
            </li>
            <li>
              <Link to="/architectural-art-prints" className="hover:text-paper/70">
                Print Buying Guide
              </Link>
            </li>
            <li>
              <Link to="/coastal-wall-art" className="hover:text-paper/70">
                Coastal Wall Art
              </Link>
            </li>
            <li>
              <Link to="/travel-collage-prints" className="hover:text-paper/70">
                Travel Collage Prints
              </Link>
            </li>
            <li>
              <Link to="/fuerteventura-art-prints" className="hover:text-paper/70">
                Fuerteventura Art Prints
              </Link>
            </li>
            <li>
              <Link to="/living-room-wall-art" className="hover:text-paper/70">
                Living Room Wall Art
              </Link>
            </li>
            <li>
              <Link to="/bedroom-wall-art" className="hover:text-paper/70">
                Bedroom Wall Art
              </Link>
            </li>
            <li>
              <Link to="/home-office-wall-art" className="hover:text-paper/70">
                Home Office Wall Art
              </Link>
            </li>
            <li>
              <Link to="/hallway-wall-art" className="hover:text-paper/70">
                Hallway Wall Art
              </Link>
            </li>
            <li>
              <Link to="/art-gifts-for-architects" className="hover:text-paper/70">
                Art Gifts for Architects
              </Link>
            </li>
            <li>
              <Link to="/housewarming-art-gifts" className="hover:text-paper/70">
                Housewarming Art Gifts
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-paper/70">
                About the Artist
              </Link>
            </li>



            <li>
              <a
                href={SHOP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-paper/70"
              >
                Printify Storefront
              </a>
            </li>
          </ul>
        </nav>

        <nav className="md:col-span-3" aria-label="Customer care and legal">
          <p className="text-[0.65rem] uppercase tracking-[0.28em] text-paper/50">
            Customer Care & Legal
          </p>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <li>
              <Link to="/contact" className="hover:text-paper/70">
                Contact Us
              </Link>
            </li>
            <li>
              <Link to="/shipping-policy" className="hover:text-paper/70">
                Shipping Policy
              </Link>
            </li>
            <li>
              <Link to="/refund-policy" className="hover:text-paper/70">
                Refund & Returns
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-paper/70">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" className="hover:text-paper/70">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/faq" className="hover:text-paper/70">
                FAQ
              </Link>
            </li>
            <li>
              <Link to="/accessibility" className="hover:text-paper/70">
                Accessibility
              </Link>
            </li>
          </ul>
          <p className="mt-6 text-xs leading-relaxed text-paper/50">
            Made to order. Fulfilled worldwide through Printify.
          </p>
        </nav>
      </div>
      <div className="border-t border-paper/15">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-[0.7rem] uppercase tracking-[0.25em] text-paper/50 md:px-12">
          <span>© {new Date().getFullYear()} GAK Creations</span>
          <span>Made with care — in the studio</span>
        </div>
      </div>
    </footer>
  );
}
