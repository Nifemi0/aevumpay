"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { isAddress, parseUnits } from "viem";
import { AgentSetup } from "@/components/AgentSetup";
import { CheckIcon, CloseIcon, KeyIcon, ShieldIcon } from "@/components/Icons";
import { CheckingSession, ErrorBox, Loading, NavRow, Screen, SubmitButton } from "@/components/ui";
import { api, ApiError, type User } from "@/lib/api";
import { agentName, rememberAgentName } from "@/lib/agentNames";
import { cleanAmount, isPositiveAmount, isValidUsername, moneyText, normUsername, shortAddr } from "@/lib/format";
import { useLoad, useRequireUser, useSession } from "@/lib/session";
import { raiseApproval, signContractCall } from "@/lib/sign";

export default function ConnectPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Connect />
    </Suspense>
  );
}

/**
 * Two ways in:
 *  - /connect with no agent: how to hook an assistant up (it then hands back a connect link).
 *  - The agent's connect link, e.g.
 *      /connect?agent=0xAB…&name=Shopping%20assistant&budget=20&max=5&days=7&payees=kemi,bolabakes
 *    The agent only proposes limits. The owner reviews and can change every one before approving,
 *    and the browser signs the grant: the agent never sees the owner's key.
 */
function Connect() {
  const user = useRequireUser();
  const q = useSearchParams();
  const agent = q.get("agent");
  if (!user) return <CheckingSession />;
  if (agent === null) return <SetupScreen />;
  if (!isAddress(agent)) return <BadLink />;
  if (agent.toLowerCase() === user.address.toLowerCase()) return <BadLink own />;
  return <Approve user={user} agent={agent} q={q} />;
}

function SetupScreen() {
  return (
    <Screen
      band={
        <>
          <NavRow title="Connect an agent" back="/allowances" />
          <div className="lcard">
            <div className="lcard-row">
              <span className="lcard-title">AI agents</span>
              <span className="round" aria-hidden="true">
                <KeyIcon size={18} />
              </span>
            </div>
            <h1 className="profile-name">Let an AI assistant pay for you</h1>
            <span className="lcard-foot wrap">It gets its own key and a budget you choose. It never sees your password or wallet key.</span>
          </div>
        </>
      }
    >
      <AgentSetup />
    </Screen>
  );
}

function BadLink({ own = false }: { own?: boolean }) {
  return (
    <Screen band={<NavRow title="Connect an agent" back="/allowances" />}>
      <ErrorBox>
        {own
          ? "This link points at your own wallet, not an agent. Ask the assistant for a fresh connect link."
          : "This link is missing the agent's address, so it may have been cut off. Ask the assistant for a fresh connect link."}
      </ErrorBox>
      <Link href="/connect" className="btn ghost">
        How to connect an assistant
      </Link>
    </Screen>
  );
}

const BUDGETS = ["10", "20", "50", "100"];
const CAPS = ["1", "5", "10", "25"];
const DAYS = [1, 7, 30, 90];

const dollars = (v: string) => moneyText(v).replace(/\.00$/, "");
const daysLabel = (d: number) => (d === 1 ? "1 day" : d === 7 ? "1 week" : `${d} days`);
const untilText = (days: number) =>
  new Date(Date.now() + days * 86400_000).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const clampDays = (v: string | null) => Math.min(90, Math.max(1, Math.round(Number(v ?? 7)) || 7));
const parseNames = (s: string) => [...new Set(s.split(/[\s,]+/).map(normUsername).filter(Boolean))];

function Approve({ user, agent, q }: { user: User; agent: `0x${string}`; q: URLSearchParams }) {
  const { account } = useSession();
  const router = useRouter();
  const name = (q.get("name") ?? agentName(agent) ?? "An agent").trim().slice(0, 60) || "An agent";
  const proposedPayees = parseNames(q.get("payees") ?? "");

  const [budget, setBudget] = useState(cleanAmount(q.get("budget") ?? "20") || "20");
  const [max, setMax] = useState(cleanAmount(q.get("max") ?? "5") || "5");
  const [days, setDays] = useState(clampDays(q.get("days")));
  const [onlySome, setOnlySome] = useState(proposedPayees.length > 0 || q.get("only") === "1");
  const [payees, setPayees] = useState<string[]>(proposedPayees);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Is this agent already connected (to you: a top-up; to someone else: the contract will refuse)?
  const existing = useLoad(
    () =>
      api.agent(agent).catch((e) => {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }),
    [agent],
  );
  const current = existing.data && existing.data.status === "active" ? existing.data : null;
  const mine = current ? current.owner.toLowerCase() === user.address.toLowerCase() : false;
  const taken = current !== null && !mine;

  const dayOptions = DAYS.includes(days) ? DAYS : [...DAYS.slice(0, 3), days].sort((a, b) => a - b);
  const budgetOk = isPositiveAmount(budget);
  const maxOk = isPositiveAmount(max) && (!budgetOk || Number(max) <= Number(budget));
  const payeesOk = !onlySome || payees.length > 0;
  const valid = budgetOk && maxOk && payeesOk && !taken;
  const who = onlySome ? (payees.length ? payees.map((p) => `@${p}`).join(", ") : "nobody yet") : "anyone";

  function addDraft(): boolean {
    const names = parseNames(draft);
    if (!names.length) return true;
    const bad = names.find((n) => !isValidUsername(n));
    if (bad) {
      setError(`"${bad}" isn't a valid @name. Use only a-z, 0-9, _ and .`);
      return false;
    }
    setPayees((p) => [...new Set([...p, ...names])]);
    setDraft("");
    setError(null);
    return true;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (onlySome && draft.trim() && !addDraft()) return;
    const names = onlySome ? [...new Set([...payees, ...parseNames(draft)])] : [];
    if (!valid && !(onlySome && names.length)) return;
    setBusy(true);
    setError(null);
    try {
      const payeeWallets: `0x${string}`[] = [];
      for (const n of names) {
        setStep(`Checking @${n}…`);
        try {
          payeeWallets.push((await api.user(n)).address as `0x${string}`);
        } catch {
          throw new Error(`There's no AevumPay account called @${n}.`);
        }
      }
      const signer = await account();
      const budgetUnits = parseUnits(budget, 6);
      setStep("Step 1 of 2: setting the budget…");
      await raiseApproval(signer, budgetUnits);
      setStep("Step 2 of 2: saving the limits…");
      const expiresAt = BigInt(Math.floor(Date.now() / 1000) + days * 86400);
      const raw = await signContractCall(signer, {
        functionName: "grantAllowance",
        args: [agent, budgetUnits, parseUnits(max, 6), expiresAt, payeeWallets],
      });
      await api.sendTx(raw);
      rememberAgentName(agent, name);
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      setStep("");
    }
  }

  if (done) {
    return (
      <Screen
        band={
          <>
            <NavRow title="Agent connected" back={false} />
            <div className="lcard">
              <div className="lcard-row">
                <span className="check">
                  <CheckIcon size={26} />
                </span>
                <span className="lcard-tag">Connected</span>
              </div>
              <h1 className="profile-name">{name} can pay for you</h1>
              <span className="lcard-foot wrap">
                Up to <b>{moneyText(budget)}</b> in total, <b>{moneyText(max)}</b> at most per payment, until {untilText(days)}.
              </span>
            </div>
          </>
        }
      >
        <div className="topup-card">
          <span className="topup-step">→</span>
          <div className="topup-body">
            <h2>Now go back to {name}</h2>
            <p>
              Tell it you&apos;ve approved. It checks its allowance and carries on. You can close this tab.
            </p>
          </div>
        </div>
        <div className="keynote">
          <span className="keynote-ic">
            <ShieldIcon size={16} />
          </span>
          <p>Every payment it makes shows in Activity with a receipt. Change its limits or switch it off any time in Spending permissions.</p>
        </div>
        <div className="grow" />
        <button type="button" className="btn" onClick={() => router.replace("/allowances")}>
          See spending permissions
        </button>
        <button type="button" className="btn ghost" onClick={() => router.replace("/")}>
          Back to home
        </button>
      </Screen>
    );
  }

  return (
    <Screen
      band={
        <>
          <NavRow title="Connect an agent" back="/allowances" />
          <div className="lcard">
            <div className="lcard-row">
              <span className="lcard-title">{mine ? "Change limits" : "Agent request"}</span>
              <span className="lcard-tag mono">{shortAddr(agent)}</span>
            </div>
            <h1 className="profile-name">{mine ? `New limits for ${name}` : `${name} wants to pay for you`}</h1>
            <span className="lcard-foot wrap" aria-live="polite">
              {budgetOk ? <b>{moneyText(budget)}</b> : "No budget"} in total, {maxOk ? <b>{moneyText(max)}</b> : "?"} at most per payment, until{" "}
              {untilText(days)}. It can pay {who}.
            </span>
          </div>
        </>
      }
    >
      {taken ? (
        <ErrorBox>
          This agent is already connected to {current?.ownerUsername ? `@${current.ownerUsername}` : "another account"}. Ask the assistant to make a new key, then
          open its new link.
        </ErrorBox>
      ) : mine && current ? (
        <div className="keynote">
          <span className="keynote-ic">
            <KeyIcon size={16} />
          </span>
          <p>
            Already connected, with <b>{moneyText(current.remaining)}</b> of {moneyText(current.budget)} left. Saving replaces those limits and
            starts its spending count again from $0.
          </p>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="contents">
        <fieldset className="pick">
          <legend>Total budget</legend>
          <div className="pick-opts" role="group" aria-label="Total budget">
            {BUDGETS.map((b) => (
              <button key={b} type="button" aria-pressed={budget === b} onClick={() => setBudget(b)}>
                {dollars(b)}
              </button>
            ))}
            <label className={`pick-custom${BUDGETS.includes(budget) ? "" : " on"}`}>
              <span>$</span>
              <input
                inputMode="decimal"
                aria-label="Other budget"
                placeholder="Other"
                value={BUDGETS.includes(budget) ? "" : budget}
                onChange={(e) => setBudget(cleanAmount(e.target.value))}
              />
            </label>
          </div>
        </fieldset>

        <fieldset className="pick">
          <legend>Most it can pay at once</legend>
          <div className="pick-opts" role="group" aria-label="Most per payment">
            {CAPS.map((c) => (
              <button key={c} type="button" aria-pressed={max === c} onClick={() => setMax(c)}>
                {dollars(c)}
              </button>
            ))}
            <label className={`pick-custom${CAPS.includes(max) ? "" : " on"}`}>
              <span>$</span>
              <input
                inputMode="decimal"
                aria-label="Other per-payment limit"
                placeholder="Other"
                value={CAPS.includes(max) ? "" : max}
                onChange={(e) => setMax(cleanAmount(e.target.value))}
              />
            </label>
          </div>
          {!maxOk && isPositiveAmount(max) && <p className="hint-bad">Can&apos;t be more than the total budget.</p>}
        </fieldset>

        <fieldset className="pick">
          <legend>For how long</legend>
          <div className="seg">
            {dayOptions.map((d) => (
              <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}>
                {daysLabel(d)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="pick">
          <legend>Who it can pay</legend>
          <div className="seg">
            <button type="button" aria-pressed={!onlySome} onClick={() => setOnlySome(false)}>
              Anyone
            </button>
            <button type="button" aria-pressed={onlySome} onClick={() => setOnlySome(true)}>
              Only people I pick
            </button>
          </div>
          {onlySome && (
            <>
              {payees.length > 0 && (
                <div className="namechips">
                  {payees.map((p) => (
                    <span key={p} className="namechip">
                      @{p}
                      <button type="button" aria-label={`Remove @${p}`} onClick={() => setPayees((all) => all.filter((x) => x !== p))}>
                        <CloseIcon size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <label className="pillfield">
                <span aria-hidden="true">@</span>
                <input
                  value={draft}
                  aria-label="Add an @name"
                  placeholder="Add an @name, e.g. kemi"
                  autoCapitalize="none"
                  autoCorrect="off"
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addDraft();
                    }
                  }}
                  onBlur={() => addDraft()}
                />
              </label>
            </>
          )}
        </fieldset>

        <ErrorBox>{error || existing.error}</ErrorBox>
        <div className="grow" />
        <p className="hint center">The contract enforces these limits. No gas to pay, and you can switch it off any time.</p>
        <SubmitButton busy={busy} busyLabel={step || "Connecting…"} disabled={!valid && !(onlySome && draft.trim())}>
          {mine ? "Save new limits" : `Connect ${name.length > 24 ? "agent" : name}`}
        </SubmitButton>
        <button type="button" className="btn ghost" onClick={() => router.replace("/")} disabled={busy}>
          {mine ? "Keep the old limits" : "Don’t connect"}
        </button>
      </form>
    </Screen>
  );
}
