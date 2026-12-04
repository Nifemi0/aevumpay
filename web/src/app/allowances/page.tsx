"use client";

import Link from "next/link";
import { useState } from "react";
import { KeyIcon, PlusIcon } from "@/components/Icons";
import { Balance, CheckingSession, ErrorBox, Loading, MoneyCard, NavRow, Screen, Spinner } from "@/components/ui";
import { api, type AgentAllowance, type User } from "@/lib/api";
import { agentName } from "@/lib/agentNames";
import { dateText, moneyText, shortAddr } from "@/lib/format";
import { useLoad, useRequireUser, useSession } from "@/lib/session";
import { signApproval, signContractCall } from "@/lib/sign";

export default function AllowancesPage() {
  const user = useRequireUser();
  if (!user) return <CheckingSession />;
  return <Allowances user={user} />;
}

/**
 * "Spending permissions": everything that can draw from this wallet without asking each time.
 * Agents with an allowance, plus the token approval those allowances and subscriptions draw on.
 */
function Allowances({ user }: { user: User }) {
  const { account } = useSession();
  const list = useLoad(() => api.allowances(), [user.id]);
  const approval = useLoad(() => api.approval(), [user.id]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function revoke(agent: string) {
    setBusy(agent);
    setError(null);
    try {
      const raw = await signContractCall(await account(), { functionName: "revokeAllowance", args: [agent as `0x${string}`] });
      await api.sendTx(raw);
      list.reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function revokeAll() {
    setBusy("all");
    setError(null);
    try {
      await api.sendTx(await signApproval(await account(), 0n));
      approval.reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const allowances = list.data?.allowances ?? [];
  const approved = approval.data?.approved ?? "0";

  return (
    <Screen
      tabs={{ business: user.role === "business" }}
      band={
        <>
          <NavRow title="Spending permissions" back="/profile" />
          <MoneyCard title="Draw limit" tag={`${allowances.filter((a) => a.status === "active").length} active`} label="AevumPay may draw up to" foot="For your agents and subscriptions, never more">
            <Balance amount={approved} />
          </MoneyCard>
        </>
      }
    >
      <p className="hint">
        Agents and subscriptions can only spend within the limits below. The contract enforces them, so a misbehaving app or AI can&apos;t go further, and you can stop any of them instantly.
      </p>
      <ErrorBox>{error || list.error}</ErrorBox>

      <div className="section-head">
        <h2>Agents</h2>
        {allowances.length > 0 && (
          <Link href="/connect" className="linkbtn">
            <PlusIcon size={16} />
            Connect
          </Link>
        )}
      </div>
      {list.loading && !list.data ? (
        <Loading />
      ) : allowances.length ? (
        <div className="list">
          {allowances.map((a) => (
            <AllowanceCard key={a.agent} a={a} busy={busy === a.agent} onRevoke={() => revoke(a.agent)} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <span className="ic">
            <KeyIcon size={20} />
          </span>
          <p>No agents yet. Connect Claude, Cursor or another AI assistant and it can pay for you, within a budget you choose.</p>
          <Link href="/connect" className="btn">
            Connect an AI agent
          </Link>
        </div>
      )}

      <div className="grow" />
      <button type="button" className="btn danger" disabled={busy !== null || approved === "0" || approved === "0.0"} onClick={revokeAll}>
        {busy === "all" ? <Spinner /> : null}
        Stop all automatic spending
      </button>
      <p className="hint center">
        Sets the draw limit to $0. Agents and subscriptions stop until you approve again.
      </p>
    </Screen>
  );
}

function AllowanceCard({ a, busy, onRevoke }: { a: AgentAllowance; busy: boolean; onRevoke: () => void }) {
  const name = agentName(a.agent) ?? "Agent";
  const pct = Math.min(100, (Number(a.spent) / Number(a.budget)) * 100 || 0);
  return (
    <div className="card">
      <div className="spread">
        <div className="min0">
          <div className="card-title">{name}</div>
          <div className="mono hint">{shortAddr(a.agent)}</div>
        </div>
        {a.status === "active" ? <span className="pill ok">Active</span> : <span className="pill bad">{a.status === "expired" ? "Expired" : "Revoked"}</span>}
      </div>
      <div>
        <div className="spread text-sm">
          <span>
            {moneyText(a.spent)} of {moneyText(a.budget)} spent
          </span>
          <span className="hint">{moneyText(a.remaining)} left</span>
        </div>
        <div className="meter" role="progressbar" aria-label="Budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="rows">
        <div className="rowk">
          <span>Max per payment</span>
          <span>{moneyText(a.maxPerPayment)}</span>
        </div>
        <div className="rowk">
          <span>{a.status === "expired" ? "Expired" : "Expires"}</span>
          <span>{dateText(a.expiresAt)}</span>
        </div>
        <div className="rowk">
          <span>Who it can pay</span>
          <span>{a.payeesRestricted ? "Only the payees you chose" : "Any @username or store"}</span>
        </div>
      </div>
      {a.status === "active" ? (
        <div className="btn-row">
          <Link href={limitsLink(a, name, "change")} className="btn ghost">
            Change limits
          </Link>
          <button type="button" className="btn danger" onClick={onRevoke} disabled={busy}>
            {busy ? <Spinner /> : null}
            Revoke
          </button>
        </div>
      ) : (
        <Link href={limitsLink(a, name, "renew")} className="btn ghost">
          Connect again
        </Link>
      )}
    </div>
  );
}

/** The approval screen, prefilled with this agent's current limits (or the same ones again). */
function limitsLink(a: AgentAllowance, name: string, mode: "change" | "renew"): string {
  const left = Math.ceil((a.expiresAt * 1000 - Date.now()) / 86400_000);
  const days = mode === "change" && left > 0 ? Math.min(90, left) : 7;
  const q = new URLSearchParams({ agent: a.agent, name, budget: a.budget, max: a.maxPerPayment, days: String(days) });
  // The chain doesn't list the payees, so a restricted agent comes back restricted: pick them again.
  if (a.payeesRestricted) q.set("only", "1");
  return `/connect?${q}`;
}
