/**
 * Payment alerts that reach a phone or computer even when AevumPay is closed (Web Push).
 *
 * The browser subscribes with this server's public VAPID key and sends us the subscription; when a
 * payment lands we send each of the payee's devices a short, end-to-end encrypted message through
 * their browser's push service (Apple, Google, Mozilla), and the app's service worker (web/public/
 * sw.js) shows it. Alerts say only what the payee could already read in their Activity.
 *
 * Off unless VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are set. Make a pair once with
 *   npx web-push generate-vapid-keys
 * and keep them: changing them silently drops every existing subscription.
 */
import webpush from "web-push";
import { allUsers, pushSubsOf, removePushSub, type PushSub } from "./db";

const PUBLIC = process.env.VAPID_PUBLIC_KEY ?? "";
const PRIVATE = process.env.VAPID_PRIVATE_KEY ?? "";
// Push services want a way to reach whoever runs the server: a mailto: or https: URL.
const SUBJECT = process.env.VAPID_SUBJECT || process.env.APP_URL || "https://pay.nuvixes.studio";

export const pushEnabled = Boolean(PUBLIC && PRIVATE);
export const vapidPublicKey = PUBLIC;

if (pushEnabled) {
  webpush.setVapidDetails(SUBJECT.startsWith("http") || SUBJECT.startsWith("mailto:") ? SUBJECT : `mailto:${SUBJECT}`, PUBLIC, PRIVATE);
} else {
  console.warn("[warn] VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY not set: payment alerts (Web Push) are off.");
}

export interface Alert {
  title: string;
  body: string;
  /** Where a tap opens, a path in the web app. */
  url: string;
  /** Alerts with the same tag replace each other instead of stacking. */
  tag?: string;
}

/** A subscription as the browser hands it over; anything else is refused. */
export function parseSubscription(v: unknown): { endpoint: string; keys: { p256dh: string; auth: string } } | null {
  if (!v || typeof v !== "object") return null;
  const s = v as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (typeof s.endpoint !== "string" || s.endpoint.length > 1000) return null;
  let url: URL;
  try {
    url = new URL(s.endpoint);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const { p256dh, auth } = s.keys ?? {};
  if (typeof p256dh !== "string" || typeof auth !== "string" || p256dh.length > 200 || auth.length > 100) return null;
  return { endpoint: s.endpoint, keys: { p256dh, auth } };
}

async function sendTo(sub: PushSub, alert: Alert) {
  try {
    await webpush.sendNotification(sub, JSON.stringify(alert), { TTL: 24 * 3600, urgency: "high" });
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    // Gone: the person turned alerts off, uninstalled, or the subscription expired.
    if (status === 404 || status === 410) removePushSub(sub.endpoint);
    else console.warn("[push] send failed:", status ?? (e as Error).message);
  }
}

/** Alert every device of the account that owns `address`. Never throws. */
export function alertAddress(address: string, alert: Alert): void {
  if (!pushEnabled) return;
  const a = address.toLowerCase();
  const user = allUsers().find((u) => u.address.toLowerCase() === a);
  if (!user) return;
  for (const sub of pushSubsOf(user.id)) void sendTo(sub, alert);
}
