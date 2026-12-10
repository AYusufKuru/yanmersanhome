"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

// Cookieless, anonymous page counts for every visitor (no consent needed).
// Order and password-reset URLs carry a secret token, and query strings may
// too: send only the path, with tokens replaced by a placeholder.
const tokenRoute = /^\/(siparis|hesap\/sifre)\/[^/]+/;

function redact(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  const path = url.pathname.replace(tokenRoute, "/$1/[token]");
  return { ...event, url: `${url.origin}${path}` };
}

export function VercelAnalytics() {
  return <Analytics beforeSend={redact} />;
}
