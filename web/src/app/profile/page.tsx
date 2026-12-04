"use client";

import { ChevronIcon, ExternalIcon, KeyIcon, LogoutIcon, RepeatIcon, ShieldIcon } from "@/components/Icons";
import { useState } from "react";
import { InstallRow } from "@/components/InstallHint";
import { Avatar, CheckingSession, CopyButton, ErrorBox, NavRow, Screen, SetRow, SubmitButton } from "@/components/ui";
import { shortAddr } from "@/lib/format";
import { AEVUM_CHAIN_ID } from "@/lib/api";
import { useRequireUser, useSession } from "@/lib/session";

export default function ProfilePage() {
  const user = useRequireUser();
  const { chainId, logout } = useSession();
  if (!user) return <CheckingSession />;

  const onAevum = chainId === AEVUM_CHAIN_ID;

  return (
    <Screen
      tabs={{ business: user.role === "business" }}
      band={
        <>
          <NavRow title="Profile" back={false} />
          <div className="lcard">
            <div className="lcard-row">
              <span className="lcard-title">AevumPay</span>
              <span className="lcard-tag">{user.role === "business" ? "Business" : "Personal"}</span>
            </div>
            <div className="who">
              <Avatar name={user.username} size="xl" />
              <div className="stack-xs min0">
                <span className="profile-name">@{user.username}</span>
                <span className="lcard-foot">{onAevum ? "QDay Aevum testnet" : chainId ? `Development chain ${chainId}` : "…"} · tUSD8</span>
              </div>
            </div>
            <div className="lcard-row">
              <span className="lcard-foot mono">{shortAddr(user.address)}</span>
              <CopyButton text={user.address} label="Copy wallet address" className="round" />
            </div>
          </div>
        </>
      }
    >
      <div className="stack-sm">
        <div className="section-head">
          <h2>Your money</h2>
        </div>
        <SetRow href="/allowances" icon={<ShieldIcon size={18} />} title="Spending permissions" sub="What agents and subscriptions may spend" />
        <SetRow href="/subscriptions" icon={<RepeatIcon size={18} />} title="Subscriptions" sub="Plans you pay for" />
        <InstallRow />
        {onAevum && (
          <a className="setrow" href={`https://explorer-test.qday.info/address/${user.address}`} target="_blank" rel="noreferrer">
            <span className="ic" aria-hidden="true">
              <ExternalIcon size={18} />
            </span>
            <span className="stack-xs min0">
              <span className="t">See your wallet on the explorer</span>
              <span className="s">Opens explorer-test.qday.info</span>
            </span>
            <span className="chev" aria-hidden="true">
              <ChevronIcon size={18} />
            </span>
          </a>
        )}
      </div>
      <div className="section-head">
        <h2>Security</h2>
      </div>
      <KeyExport />
      <div className="grow" />
      <button
        type="button"
        className="btn danger"
        onClick={async () => {
          // Full navigation, so this signed-in screen doesn't first bounce to /login?next=/profile.
          await logout();
          window.location.assign("/");
        }}
      >
        <LogoutIcon size={17} />
        Log out
      </button>
    </Screen>
  );
}

/** Self-custody made real: decrypt the key in this browser and show it, after the password again. */
function KeyExport() {
  const { exportKey } = useSession();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (key) {
    return (
      <div className="card">
        <div className="spread">
          <h3 className="card-title">Your private key</h3>
          <CopyButton text={key} label="Copy private key" className="linkbtn">
            Copy
          </CopyButton>
        </div>
        <div className="codebox">{key}</div>
        <p className="hint text-out">
          Anyone with this key controls your wallet. Never share it. Store it somewhere offline.
        </p>
        <button type="button" className="btn ghost" onClick={() => setKey(null)}>
          Hide key
        </button>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="keynote">
        <span className="keynote-ic">
          <KeyIcon size={16} />
        </span>
        <p>
          Your key was created in this browser and is stored encrypted with your password. AevumPay keeps a locked backup it can&apos;t open, so it can&apos;t move your money.
        </p>
      </div>
      {open ? (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              setKey(await exportKey(password));
              setPassword("");
              setOpen(false);
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="field">
            <label htmlFor="export-password">Password</label>
            <input id="export-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required autoFocus />
          </div>
          <ErrorBox>{error}</ErrorBox>
          <SubmitButton busy={busy} busyLabel="Decrypting…">
            Show private key
          </SubmitButton>
        </form>
      ) : (
        <button type="button" className="btn ghost" onClick={() => setOpen(true)}>
          Export private key
        </button>
      )}
    </div>
  );
}
