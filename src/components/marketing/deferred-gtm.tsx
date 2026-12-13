"use client";

import { GoogleTagManager } from "@next/third-parties/google";
import { useEffect, useRef, useState } from "react";
import {
  googleConsentState, hasAnalyticsConsent, MEASUREMENT_CONSENT_EVENT, MEASUREMENT_CONSENT_KEY,
  readMeasurementChoice, type MeasurementChoice,
} from "@/lib/marketing/measurement-consent";

/** Preserve the agency container, loading it only after the existing opt-in.
 * Consent defaults/updates follow Google's Consent Mode v2 guidance. Deferral
 * still keeps tags out of the initial rendering path. No pre-consent replay.
 */
export function DeferredGTM({ gtmId }: { gtmId: string }) {
  const [choice, setChoice] = useState<MeasurementChoice | null>(null);
  const [load, setLoad] = useState(false);
  const previous = useRef<MeasurementChoice | null | undefined>(undefined);

  useEffect(() => {
    const target = window as unknown as { dataLayer?: unknown[] };
    target.dataLayer ??= [];
    const queue = target.dataLayer;
    function tag(...args: unknown[]) {
      if (args.length) queue.push(arguments);
    }
    previous.current = undefined;
    // Defaults precede every possible container load. This queues no network request.
    tag("consent", "default", googleConsentState(null));
    tag("set", { allow_google_signals: false, allow_ad_personalization_signals: false });
    function sync(event?: Event) {
      if (event instanceof StorageEvent && event.key !== MEASUREMENT_CONSENT_KEY && event.key !== null) return;
      const next = readMeasurementChoice();
      if (next !== previous.current) {
        tag("consent", "update", googleConsentState(next));
        previous.current = next;
        setChoice(next);
      }
    }
    sync();
    document.addEventListener(MEASUREMENT_CONSENT_EVENT, sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    const expiry = window.setInterval(sync, 60_000);
    return () => {
      document.removeEventListener(MEASUREMENT_CONSENT_EVENT, sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
      window.clearInterval(expiry);
    };
  }, []);

  const permitted = choice === "yes" || choice === "stats" || choice === "ads";
  useEffect(() => {
    if (!permitted) { setLoad(false); return; }
    if (load) return;
    const trigger = () => { if (hasAnalyticsConsent()) setLoad(true); };
    const events = ["scroll", "pointerdown", "keydown", "touchstart", "mousemove"] as const;
    events.forEach(e => window.addEventListener(e, trigger, { once: true, passive: true }));
    const idle = window.setTimeout(trigger, 3500);
    return () => {
      events.forEach(e => window.removeEventListener(e, trigger));
      window.clearTimeout(idle);
    };
  }, [permitted, load]);

  return permitted && load ? <GoogleTagManager gtmId={gtmId} /> : null;
}
