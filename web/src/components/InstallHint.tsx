"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AddSquareIcon, CloseIcon, LogoMark, ShareIcon } from "./Icons";
import { SetRow } from "./ui";

/**
 * "Add to Home Screen".
 *
 * Android / desktop Chrome and Edge fire `beforeinstallprompt` once the page is installable (see
 * app/manifest.ts); we keep that event and show our own Install button instead of the browser's
 * mini bar. iPhones and iPads have no such event: there the only way is Share › Add to Home Screen,
 * so we show those steps. Inside the installed app (display-mode standalone) nothing shows.
 */

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const DISMISS_KEY = "aevumpay.install.dismissed";
const DISMISS_DAYS = 14;

let deferred: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Mounted once in the root layout, so the browser's install event is kept on whichever page it fires. */
export function InstallCapture() {
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault(); // we offer it ourselves, at a calmer moment
      deferred = e as InstallEvent;
      notify();
    };
    const onInstalled = () => {
      deferred = null;
      installed = true;
      notify();
    };
    const early = (window as Window & { __aevumInstall?: InstallEvent }).__aevumInstall;
    if (early && !deferred) {
      deferred = early;
      notify();
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}

type Mode = "prompt" | "ios" | null;

export function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
export function isIOS() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; a touch screen gives it away.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function getMode(): Mode {
  if (installed || isStandalone()) return null;
  if (deferred) return "prompt";
  if (isIOS()) return "ios";
  return null;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** How this browser can add AevumPay to the home screen, if it can (null on the server and once installed). */
export function useInstall() {
  const mode = useSyncExternalStore(subscribe, getMode, () => null);
  const [steps, setSteps] = useState(false);
  const start = useCallback(async () => {
    if (deferred) {
      const e = deferred;
      await e.prompt();
      const { outcome } = await e.userChoice;
      deferred = null; // a prompt can be used only once
      if (outcome === "accepted") installed = true;
      notify();
    } else if (isIOS()) {
      setSteps(true);
    }
  }, []);
  return { mode, start, steps, closeSteps: () => setSteps(false) };
}

/**
 * A quiet card above the tab bar on Home (phones only), a few seconds after it loads.
 * "Not now" hides it for two weeks; Profile keeps a permanent "Add to Home Screen" row.
 */
export function InstallHint() {
  const { mode, start, steps, closeSteps } = useInstall();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!mode) return;
    let dismissedAt = 0;
    try {
      dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    } catch {}
    if (Date.now() - dismissedAt < DISMISS_DAYS * 864e5) return;
    const t = setTimeout(() => setShow(true), 2500);
    return () => clearTimeout(t);
  }, [mode]);

  const dismiss = () => {
    setShow(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
  };

  return (
    <>
      {show && mode && !steps && (
        <aside className="install-hint" aria-label="Add AevumPay to your Home Screen">
          <span className="install-app" aria-hidden="true">
            <LogoMark size={22} />
          </span>
          <span className="stack-xs min0">
            <span className="install-t">Add AevumPay to your Home Screen</span>
            <span className="install-s">Open it in one tap, full screen, like an app.</span>
          </span>
          <button
            type="button"
            className="install-go"
            onClick={async () => {
              await start();
              if (mode === "prompt") setShow(false);
            }}
          >
            {mode === "prompt" ? "Install" : "Show me"}
          </button>
          <button type="button" className="install-x" aria-label="Not now" onClick={dismiss}>
            <CloseIcon size={16} />
          </button>
        </aside>
      )}
      {steps && (
        <IOSSteps
          onClose={() => {
            closeSteps();
            dismiss();
          }}
        />
      )}
    </>
  );
}

/** The Profile row: always there (until installed), for anyone who closed the hint. */
export function InstallRow() {
  const { mode, start, steps, closeSteps } = useInstall();
  if (!mode) return null;
  return (
    <>
      <SetRow onClick={start} icon={<AddSquareIcon size={18} />} title="Add to Home Screen" sub="Open AevumPay like an app" />
      {steps && <IOSSteps onClose={closeSteps} />}
    </>
  );
}

export function IOSSteps({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="install-scrim" onClick={onClose}>
      <div className="install-sheet" role="dialog" aria-modal="true" aria-labelledby="install-title" onClick={(e) => e.stopPropagation()}>
        <div className="install-grab" aria-hidden="true" />
        <div className="install-head">
          <span className="install-app lg" aria-hidden="true">
            <LogoMark size={30} />
          </span>
          <h2 id="install-title">Add AevumPay to your Home Screen</h2>
        </div>
        <ol className="install-steps">
          <li>
            <span className="install-n">1</span>
            <span>
              Tap <b>Share</b> <span className="install-key" aria-hidden="true"><ShareIcon size={16} /></span> in the browser bar (in newer Safari it&apos;s under <b>⋯</b>)
            </span>
          </li>
          <li>
            <span className="install-n">2</span>
            <span>
              Scroll down and tap <b>Add to Home Screen</b> <span className="install-key" aria-hidden="true"><AddSquareIcon size={16} /></span>
            </span>
          </li>
          <li>
            <span className="install-n">3</span>
            <span>
              Tap <b>Add</b>. AevumPay appears next to your other apps.
            </span>
          </li>
        </ol>
        <p className="install-note">The app keeps its own sign-in, so you&apos;ll log in once the first time you open it.</p>
        <button type="button" className="btn" onClick={onClose} autoFocus>
          Got it
        </button>
      </div>
    </div>
  );
}
