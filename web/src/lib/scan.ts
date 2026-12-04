/**
 * What a scanned QR code means inside AevumPay. Pay links, requests, shops, plans and receipts from
 * this site open their own page; an @name (or a plain username) opens Send with it filled in.
 * Links to other sites are never followed from a scan.
 */
import { isValidUsername } from "./format";

export type ScanTarget = { kind: "open"; path: string; label: string } | { kind: "unknown"; text: string };

const KNOWN_HOSTS = ["pay.nuvixes.studio", "aevumpay-theta.vercel.app"];
const APP_PATH = /^\/(pay|shop|subscribe|receipt)\/[^/]+/;

export function readScan(raw: string, origin: string): ScanTarget {
  const text = raw.trim();
  let url: URL | null = null;
  try {
    url = new URL(text);
  } catch {
    url = null;
  }
  if (url && (url.protocol === "https:" || url.protocol === "http:")) {
    const ours = url.origin === origin || KNOWN_HOSTS.includes(url.hostname);
    const m = url.pathname.match(APP_PATH);
    if (ours && m) {
      const what = m[1] === "pay" ? "pay link" : m[1] === "shop" ? "shop" : m[1] === "subscribe" ? "plan" : "receipt";
      return { kind: "open", path: url.pathname + url.search, label: `Opening ${what}…` };
    }
    return { kind: "unknown", text };
  }
  const name = text.replace(/^aevumpay:/i, "").replace(/^@/, "");
  // Only the exact, canonical form: a code saying "Ada" is not quietly read as @ada.
  if (isValidUsername(name)) {
    const to = name;
    return { kind: "open", path: `/send?to=${encodeURIComponent(to)}`, label: `Paying @${to}…` };
  }
  return { kind: "unknown", text };
}
