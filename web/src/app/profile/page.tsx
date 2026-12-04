"use client";

import Link from "next/link";
import { CheckIcon, ChevronIcon, CopyIcon, ExternalIcon, KeyIcon, LinkIcon, LogoutIcon, RepeatIcon, ScanIcon, ShieldIcon } from "@/components/Icons";
import { useState, type ReactNode } from "react";
import { AlertsRow } from "@/components/Alerts";
import { InstallRow } from "@/components/InstallHint";
import { Avatar, CheckingSession, CopyButton, copyText, ErrorBox, NavRow, Screen, SetRow, SubmitButton } from "@/components/ui";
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
          <nav className="actionbar" aria-label="Share">
            <Link href="/request">
              <span className="ic">
                <ScanIcon size={22} />
              </span>
              My QR
            </Link>
            <CopyAction text={typeof window === "undefined" ? "" : `${window.location.origin}/pay/${user.username}`} icon={<LinkIcon size={22} />}>
              Pay link
            </CopyAction>
            <CopyAction text={`@${user.username}`} icon={<CopyIcon size={22} />}>
              Copy @name
            </CopyAction>
          </nav>
        </>
      }
    >
      <div className="stack-sm">
        <div className="section-head">
          <h2>Your money</h2>
        </div>
        <SetRow href="/allowances" icon={<ShieldIcon size={18} />} title="Spending permissions" sub="What agents and subscriptions may spend" />
        <SetRow href="/subscriptions" icon={<RepeatIcon size={18} />} title="Subscriptions" sub="Plans you pay for" />
        <AlertsRow />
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
      <SetRow
        danger
        icon={<LogoutIcon size={18} />}
        title="Log out"
        onClick={async () => {
          // Full navigation, so this signed-in screen doesn't first bounce to /login?next=/profile.
          await logout();
          window.location.assign("/");
        }}
      />
    </Screen>
  );
}

/** A round action on the frame that copies something and says so for a moment. */
function CopyAction({ text, icon, children }: { text: string; icon: ReactNode; children: ReactNode }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }
      }}
    >
      <span className="ic">{done ? <CheckIcon size={22} /> : icon}</span>
      <span aria-live="polite">{done ? "Copied" : children}</span>
    </button>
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

  if (!open) {
    return <SetRow icon={<KeyIcon size={18} />} title="Export private key" sub="Your key lives in this browser" onClick={() => setOpen(true)} />;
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
    </div>
  );
}
