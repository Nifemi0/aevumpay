"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BackspaceIcon, PenIcon } from "@/components/Icons";
import { CheckingSession, ErrorBox, Loading, NavRow, Screen, Spinner, SubmitButton, Who } from "@/components/ui";
import { ApiError, api, type PublicUser } from "@/lib/api";
import { cleanAmount, hasBadUsernameChars, isPositiveAmount, moneyText, normUsername, shortAddr, USERNAME_CHARS_HINT } from "@/lib/format";
import { saveLocalReceipt } from "@/lib/receipts";
import { useLoad, useRequireUser, useSession } from "@/lib/session";
import { signPayment } from "@/lib/sign";

export default function SendPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Send />
    </Suspense>
  );
}

type Lookup = { state: "idle" } | { state: "checking" } | { state: "found"; user: PublicUser } | { state: "missing" } | { state: "invalid" } | { state: "error"; message: string };

function Send() {
  const user = useRequireUser();
  const { account } = useSession();
  const router = useRouter();
  const params = useSearchParams();
  const [toRaw, setToRaw] = useState(params.get("to") ?? "");
  const [amount, setAmount] = useState(cleanAmount(params.get("amount") ?? ""));
  const [note, setNote] = useState(params.get("note") ?? "");
  const [lookup, setLookup] = useState<Lookup>({ state: "idle" });
  const [editingTo, setEditingTo] = useState(!params.get("to"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const balance = useLoad(user ? () => api.balance() : null, [user?.id]);
  // On a phone the number pad below types the amount, so the system keyboard stays out of the way.
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia("(pointer: coarse)").matches), []);

  const to = normUsername(toRaw);

  useEffect(() => {
    // Never "fix up" a name: "ad-a" must not quietly become "ada".
    if (hasBadUsernameChars(to)) return setLookup({ state: "invalid" });
    if (to.length < 3) return setLookup({ state: "idle" });
    setLookup({ state: "checking" });
    const t = setTimeout(() => {
      api
        .user(to)
        .then((u) => {
          setLookup({ state: "found", user: u });
          if (params.get("to")) setEditingTo(false);
        })
        .catch((e) => setLookup(e instanceof ApiError && e.status === 404 ? { state: "missing" } : { state: "error", message: (e as Error).message }));
    }, 300);
    return () => clearTimeout(t);
  }, [to, params]);

  if (!user) return <CheckingSession />;

  const self = to === user.username;
  const over = balance.data && isPositiveAmount(amount) && Number(amount) > Number(balance.data.balance);
  const ready = lookup.state === "found" && !self && isPositiveAmount(amount) && !over;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      // Signed here with the key in this browser; the server only relays it and pays the gas.
      if (lookup.state !== "found") return;
      // The payee and note are part of what we sign, so a relay can't redirect or relabel it.
      const authorization = await signPayment(await account(), amount, { payee: lookup.user.address as `0x${string}`, memo: note.trim() });
      const r = await api.send(to, amount, note.trim(), authorization);
      saveLocalReceipt(r.paymentId, { note: note.trim() || undefined, txHash: r.txHash, explorer: r.explorer, blockNumber: r.blockNumber, counterparty: to });
      router.replace(`/receipt/${r.paymentId}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const found = lookup.state === "found" ? lookup.user : null;
  const max = balance.data ? cleanAmount(String(Math.floor(Number(balance.data.balance) * 100) / 100)) : null;
  const quick: { label: string; value: string }[] = [
    { label: "$5", value: "5" },
    { label: "$10", value: "10" },
    { label: "$20", value: "20" },
    ...(max && Number(max) > 0 ? [{ label: "Max", value: max }] : []),
  ];
  function press(key: string) {
    if (key === "back") return setAmount((a) => a.slice(0, -1));
    setAmount((a) => (key === "." && a.includes(".") ? a : cleanAmount(a + key)));
  }

  return (
    <Screen
      band={
        <>
          <NavRow title="Send" back="/" />
          <div className="lcard">
            <div className="lcard-row">
              {found && !editingTo ? (
                <>
                  <Who name={`@${found.username}`} sub={<span className="mono">{shortAddr(found.address)}</span>} />
                  <button type="button" className="linkbtn" onClick={() => setEditingTo(true)}>
                    Change
                  </button>
                </>
              ) : (
                <>
                  <span className="lcard-title">Send money</span>
                  <span className="lcard-tag">tUSD8</span>
                </>
              )}
            </div>
            <div className="stack-xs">
              <label htmlFor="amount" className="lcard-label">
                You send
              </label>
              <div className="amount-big">
                <span aria-hidden="true">$</span>
                <input
                  id="amount"
                  form="send-form"
                  inputMode={touch ? "none" : "decimal"}
                  value={amount}
                  onChange={(e) => setAmount(cleanAmount(e.target.value))}
                  placeholder="0.00"
                  autoFocus={Boolean(params.get("to")) && !params.get("amount")}
                />
              </div>
            </div>
            <div className="lcard-row">
              <span className="lcard-foot">
                Available <b>{balance.data ? moneyText(balance.data.balance) : "$—"}</b>
              </span>
              <span className="lcard-foot">No fee</span>
            </div>
          </div>
          <div className="chips" role="group" aria-label="Quick amounts">
            {quick.map((q) => (
              <button key={q.label} type="button" aria-pressed={amount === q.value} onClick={() => setAmount(q.value)}>
                {q.label}
              </button>
            ))}
          </div>
        </>
      }
    >
      <form id="send-form" onSubmit={onSubmit} className="contents">
        {(!found || editingTo) && (
          <>
            <div className="field">
              <label htmlFor="to">To</label>
              <div className="row">
                <span className="prefix">@</span>
                <input
                  id="to"
                  value={toRaw}
                  onChange={(e) => setToRaw(e.target.value)}
                  onBlur={() => found && !self && setEditingTo(false)}
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="username"
                  autoFocus={!params.get("to")}
                />
                {lookup.state === "checking" && <Spinner size={16} label="Looking up" className="muted" />}
                {found && !self && <span className="pill ok">Found</span>}
              </div>
            </div>
            <p className="hint" aria-live="polite">
              {self
                ? "That's you. Pick someone else."
                : lookup.state === "invalid"
                  ? `That isn't an @name. ${USERNAME_CHARS_HINT}`
                : lookup.state === "missing"
                  ? `No one has @${to} yet. Check the spelling.`
                  : lookup.state === "error"
                    ? lookup.message
                    : found
                      ? `Paying @${found.username} · ${shortAddr(found.address)}`
                      : "Type their @username."}
            </p>
          </>
        )}
        {over && <p className="hint text-out">That&apos;s more than your balance.</p>}

        <label className="pillfield">
          <PenIcon size={18} />
          <span className="sr-only">Note</span>
          <input id="note" maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" />
        </label>
        <div className="keypad" role="group" aria-label="Number pad">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0"].map((k) => (
            <button key={k} type="button" onClick={() => press(k)}>
              {k}
            </button>
          ))}
          <button type="button" onClick={() => press("back")} aria-label="Delete">
            <BackspaceIcon size={22} />
          </button>
        </div>
        <ErrorBox>{error}</ErrorBox>
        <div className="grow" />
        <SubmitButton busy={busy} busyLabel="Sending…" disabled={!ready}>
          {isPositiveAmount(amount) ? `Send ${moneyText(amount)}` : "Send"}
        </SubmitButton>
      </form>
    </Screen>
  );
}
