/**
 * Payment alerts on this device, even when AevumPay is closed (Web Push).
 *
 * The service worker (public/sw.js) shows what the server sends. Support differs by device:
 *   - Android, Windows, Mac, Linux (Chrome, Edge, Firefox, Safari 16+): works in the browser.
 *   - iPhone and iPad (iOS 16.4+): only from the app added to the Home Screen.
 */
import { api, ApiError } from "./api";

export type AlertState =
  | "on" // subscribed here
  | "off" // can be turned on
  | "blocked" // the person said no in the browser's prompt; only browser settings can undo it
  | "needs-install" // iPhone/iPad in Safari: add to Home Screen first
  | "unsupported" // this browser can't do push
  | "server-off"; // the server has no push keys

function isIOS() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function pushSupported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (existing) return existing;
  await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  return navigator.serviceWorker.ready;
}

/** Where alerts stand on this device. */
export async function alertState(): Promise<AlertState> {
  if (typeof window === "undefined") return "unsupported";
  if (!pushSupported()) return isIOS() && !isStandalone() ? "needs-install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  return sub && Notification.permission === "granted" ? "on" : "off";
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Ask for permission (must run from a tap), subscribe, and tell the server. */
export async function turnOnAlerts(): Promise<AlertState> {
  if (!pushSupported()) return alertState();
  let key: string;
  try {
    key = (await api.pushKey()).key;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return "server-off";
    throw e;
  }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "blocked" : "off";
  const reg = await registration();
  let sub = await reg.pushManager.getSubscription();
  // A subscription made with another key (the server's keys changed) can't receive: replace it.
  const current = sub?.options.applicationServerKey;
  if (sub && current && btoa(String.fromCharCode(...new Uint8Array(current))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") !== key) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
  await api.pushSubscribe(sub.toJSON());
  return "on";
}

export async function turnOffAlerts(): Promise<AlertState> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (sub) {
    await api.pushUnsubscribe(sub.endpoint).catch(() => {});
    await sub.unsubscribe();
  }
  return alertState();
}

/**
 * Keep the server's copy fresh: browsers rotate subscriptions now and then, and a new login on
 * this device should get this device's alerts. Quiet; call once per signed-in session.
 */
export async function refreshAlerts(): Promise<void> {
  if (!pushSupported() || Notification.permission !== "granted") return;
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (sub) await api.pushSubscribe(sub.toJSON()).catch(() => {});
}

/** On logout: stop this device getting the old account's alerts. */
export async function forgetAlerts(): Promise<void> {
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (!sub) return;
  await api.pushUnsubscribe(sub.endpoint).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}
