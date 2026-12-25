"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { preconnect } from "react-dom";

// Optional on the pricing page. Only load the payment library on checkout intent.
// No Stripe customer, PaymentIntent, subscription or order is created here.
export default function CheckoutWarmup() {
  const router = useRouter();
  preconnect("https://js.stripe.com");
  preconnect("https://api.stripe.com", { crossOrigin: "anonymous" });
  useEffect(() => {
    if (navigator.connection?.saveData) return;
    const seen = new Set();
    function warm(event) {
      const target = event.target?.closest?.('a[href],button');
      if (!target) return;
      const href = target.getAttribute("href");
      if (href) {
        const url = new URL(href, location.href);
        if (url.origin !== location.origin || url.pathname !== "/checkout") return;
        if (!seen.has(url.href)) {
          seen.add(url.href);
          router.prefetch(url.pathname + url.search);
        }
      } else if (!target.closest("[data-checkout]")) return;
      // Stripe.js injects its own script on import, shared with the checkout page.
      if (!seen.has("stripe")) {
        seen.add("stripe");
        import("@stripe/stripe-js").catch(() => seen.delete("stripe"));
      }
    }
    const events = ["pointerover","focusin","pointerdown"];
    events.forEach(name=>document.addEventListener(name,warm,true));
    return () => events.forEach(name=>document.removeEventListener(name,warm,true));
  },[router]);
  return null;
}
