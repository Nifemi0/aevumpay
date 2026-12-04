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

const BAR_LINE: Partial<Record<AlertState, string>> = {
  on: "On for this device",
  off: "When money arrives, even with the app closed",
  blocked: "Blocked in your browser settings",
  "needs-install": "Add AevumPay to your Home Screen first",
};

/** On the frame under Notifications' card: pop-up alerts, and the one button that turns them on. */
export function AlertsBar() {
  const { state, busy, error, toggle } = useAlerts();
  const { start, steps, closeSteps } = useInstall();
  if (!state || !BAR_LINE[state]) return null;
  return (
    <div className="alerts-bar">
      <div className="min0">
        <b>Pop-up alerts</b>
        <span>{error ?? BAR_LINE[state]}</span>
      </div>
      {state === "off" && (
        <button type="button" className="alerts-btn" onClick={toggle} disabled={busy}>
          {busy ? "Turning on…" : "Turn on"}
        </button>
      )}
      {state === "needs-install" && (
        <button type="button" className="alerts-btn" onClick={start}>
          Show me how
        </button>
      )}
      {state === "on" && <span className="alerts-on">On</span>}
      {steps && <IOSSteps onClose={closeSteps} />}
    </div>
  );
}
