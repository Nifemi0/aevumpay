"use client";

import { useEffect, useState } from "react";
import { alertState, turnOffAlerts, turnOnAlerts, type AlertState } from "@/lib/push";
import { BellIcon } from "./Icons";
import { IOSSteps, useInstall } from "./InstallHint";
import { SetRow } from "./ui";

const SUB: Record<AlertState, string> = {
  on: "On for this device. Tap to turn off",
  off: "Get a pop-up the moment money arrives, even with the app closed",
  blocked: "Blocked in your browser settings. Allow notifications for this site, then come back",
  "needs-install": "On iPhone, add AevumPay to your Home Screen first, then turn them on there",
  unsupported: "This browser can't show alerts. Try Chrome, Safari or Firefox",
  "server-off": "Not available on this server yet",
};

/** Where alerts stand here, and a way to change it. `null` while checking. */
export function useAlerts() {
  const [state, setState] = useState<AlertState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void alertState().then(setState);
  }, []);
  const toggle = async () => {
    if (busy || !state) return;
    setBusy(true);
    setError(null);
    try {
      setState(state === "on" ? await turnOffAlerts() : await turnOnAlerts());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't change alerts. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return { state, busy, error, toggle };
}

/** Profile's settings row. */
export function AlertsRow() {
  const { state, busy, error, toggle } = useAlerts();
  const { start, steps, closeSteps } = useInstall();
  if (!state) return null;
  const onClick = state === "needs-install" ? start : state === "on" || state === "off" ? toggle : undefined;
  return (
    <>
      <SetRow
        onClick={onClick ?? (() => {})}
        icon={<BellIcon size={18} />}
        title={
          <>
            Payment alerts{" "}
            <span className={`pill ${state === "on" ? "ok" : "wait"}`}>{busy ? "…" : state === "on" ? "On" : "Off"}</span>
          </>
        }
        sub={SUB[state]}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {steps && <IOSSteps onClose={closeSteps} />}
    </>
  );
}

/** A prompt at the top of Notifications while alerts are off and can be turned on. */
export function AlertsPrompt() {
  const { state, busy, error, toggle } = useAlerts();
  const { start, steps, closeSteps } = useInstall();
  if (state !== "off" && state !== "needs-install") return null;
  return (
    <div className="alerts-prompt">
      <span className="ic" aria-hidden="true">
        <BellIcon size={20} />
      </span>
      <div className="stack-xs min0">
        <b>Never miss a payment</b>
        <span>{SUB[state]}.</span>
        {error && <span className="error-text">{error}</span>}
      </div>
      {steps && <IOSSteps onClose={closeSteps} />}
      <button type="button" className="btn small" onClick={state === "needs-install" ? start : toggle} disabled={busy}>
        {state === "needs-install" ? "Show me how" : busy ? "Turning on…" : "Turn on"}
      </button>
    </div>
  );
}
