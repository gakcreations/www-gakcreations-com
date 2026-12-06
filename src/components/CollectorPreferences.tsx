import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CURRENCIES,
  CURRENCY_NAMES,
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  UNITS,
  detectCollectorPreferences,
  formatFromGalleryPrice,
  formatSizeLabel,
  parseStoredPreferences,
  type CollectorPreferences,
  type Currency,
  type Unit,
} from "@/lib/collector-preferences";

type ContextValue = CollectorPreferences & {
  setUnit: (unit: Unit) => void;
  setCurrency: (currency: Currency) => void;
};

const CollectorPreferencesContext = createContext<ContextValue>({
  ...DEFAULT_PREFERENCES,
  setUnit: () => {},
  setCurrency: () => {},
});

/**
 * Site-wide unit and currency. The server and the first browser render both use
 * inches and US dollars; the saved or detected choice is applied after mount so
 * the two renders match.
 */
export function CollectorPreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<CollectorPreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    let saved: CollectorPreferences | null = null;
    try {
      saved = parseStoredPreferences(window.localStorage.getItem(PREFERENCES_STORAGE_KEY));
    } catch {
      // Storage can be blocked; fall back to detection.
    }
    setPreferences(
      saved ??
        detectCollectorPreferences({
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          languages: navigator.languages?.length ? navigator.languages : [navigator.language],
        }),
    );
  }, []);

  const update = useCallback((change: Partial<CollectorPreferences>) => {
    setPreferences((current) => {
      const next = { ...current, ...change };
      try {
        window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Choice still applies for this visit.
      }
      return next;
    });
  }, []);

  const value = useMemo<ContextValue>(
    () => ({
      ...preferences,
      setUnit: (unit) => update({ unit }),
      setCurrency: (currency) => update({ currency }),
    }),
    [preferences, update],
  );

  return <CollectorPreferencesContext.Provider value={value}>{children}</CollectorPreferencesContext.Provider>;
}

export const useCollectorPreferences = () => useContext(CollectorPreferencesContext);

const optionClass = (active: boolean) =>
  `inline-flex h-9 items-center px-1 font-body text-[0.65rem] font-medium uppercase tracking-[0.22em] transition-colors ${
    active ? "text-ink underline decoration-ink/60 underline-offset-[6px]" : "text-ink-soft/70 hover:text-ink"
  }`;

/** Low-profile "IN / CM   USD · EUR · GBP" switcher for the header. */
export function CollectorPreferencesSwitcher() {
  const { unit, currency, setUnit, setCurrency } = useCollectorPreferences();
  return (
    <div className="flex items-center gap-5 whitespace-nowrap md:gap-7">
      <div role="group" aria-label="Show sizes in" className="flex items-center gap-1">
        {UNITS.map((u, i) => (
          <span key={u} className="flex items-center gap-1">
            {i > 0 && <span aria-hidden className="text-[0.65rem] text-ink-soft/50">/</span>}
            <button
              type="button"
              aria-pressed={unit === u}
              aria-label={u === "in" ? "Inches" : "Centimetres"}
              onClick={() => setUnit(u)}
              className={optionClass(unit === u)}
            >
              {u}
            </button>
          </span>
        ))}
      </div>
      <div role="group" aria-label="Show prices in" className="flex items-center gap-1">
        {CURRENCIES.map((c, i) => (
          <span key={c} className="flex items-center gap-1">
            {i > 0 && <span aria-hidden className="text-[0.65rem] text-ink-soft/50">·</span>}
            <button
              type="button"
              aria-pressed={currency === c}
              aria-label={CURRENCY_NAMES[c]}
              onClick={() => setCurrency(c)}
              className={optionClass(currency === c)}
            >
              {c}
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

/** "From $60" / "From ≈ €60" for a listed work in the visitor's currency; nothing when it has no price. */
export function FromPrice({ of }: { of: { price?: string | undefined; priceCurrency?: string | undefined } }) {
  const { currency } = useCollectorPreferences();
  return <>{formatFromGalleryPrice(of, currency)}</>;
}

/** A shop-listing size ("12″ × 16″") in the visitor's unit. */
export function useSizeLabel() {
  const { unit } = useCollectorPreferences();
  return useCallback((size: string) => formatSizeLabel(size, unit), [unit]);
}
