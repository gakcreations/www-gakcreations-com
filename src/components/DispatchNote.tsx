import { useEffect, useState } from "react";
import { detectDeliveryRegion, type DeliveryRegion } from "@/lib/artwork-display";
import { dispatchNote } from "@/lib/store-facts";

/**
 * Single-line delivery note under a buy button. The server and first browser
 * render show the all-countries wording; the visitor's region is applied after
 * mount so the two renders match.
 */
export function DispatchNote({ className = "" }: { className?: string }) {
  const [region, setRegion] = useState<DeliveryRegion | null>(null);
  useEffect(() => {
    setRegion(
      detectDeliveryRegion({
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        languages: navigator.languages?.length ? navigator.languages : [navigator.language],
      }),
    );
  }, []);
  return (
    <p data-testid="dispatch-note" className={`text-xs leading-relaxed text-ink-soft ${className}`}>
      {dispatchNote(region)}
    </p>
  );
}
