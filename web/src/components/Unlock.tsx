"use client";

import { useState } from "react";
import { useSession } from "@/lib/session";
import { KeyIcon } from "./Icons";
import { ErrorBox, Screen, SubmitButton } from "./ui";

/** Shown when the session is valid but this browser doesn't hold the wallet key yet. */
export function Unlock() {
  const { user, unlock, logout } = useSession();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await unlock(password);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen
      band={
        <div className="lcard mt-4">
          <div className="lcard-row">
            <span className="lcard-title">Unlock your wallet</span>
            <span className="round" aria-hidden="true">
              <KeyIcon size={18} />
            </span>
          </div>
          <span className="lcard-foot wrap">Your key lives in your browser. This one doesn&apos;t have it yet, so enter your password to unlock @{user?.username}.</span>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="contents">
        <div className="field">
          <label htmlFor="unlock-password">Password</label>
          <input id="unlock-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required autoFocus />
        </div>
        <ErrorBox>{error}</ErrorBox>
        <div className="grow" />
        <SubmitButton busy={busy} busyLabel="Unlocking…">
          Unlock
        </SubmitButton>
        <button type="button" className="btn ghost" onClick={() => logout().then(() => window.location.assign("/"))}>
          Log out
        </button>
      </form>
    </Screen>
  );
}
