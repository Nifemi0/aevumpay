"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { AlertsBar } from "@/components/Alerts";
import { BellIcon } from "@/components/Icons";
import { counterpartyName, readableNote } from "@/components/TxRow";
import { Avatar, Balance, CheckingSession, ErrorBox, MoneyCard, NavRow, Screen } from "@/components/ui";
import { api, type ActivityItem } from "@/lib/api";
import { moneyText, subAmounts, sumAmounts } from "@/lib/format";
import { markSeen, seenBlock } from "@/lib/seen";
import { useLoad, useRequireUser } from "@/lib/session";

/**
 * Notifications, card-first like Home: the lime card says what came in since the last visit, the
 * alerts switch sits on the frame under it, and the panel lists money in, "New" then "Earlier".
 * Opening this screen marks everything as seen.
 */
export default function NotificationsPage() {
  const user = useRequireUser();
  const activity = useLoad(user ? () => api.activity(60) : null, [user?.id]);
  const requests = useLoad(user ? () => api.requests() : null, [user?.id]);

  // Payments that paid one of your requests, by tx hash, so a row can say which request.
  const requestFor = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of requests.data?.requests ?? []) for (const p of r.payments) m.set(p.txHash.toLowerCase(), r.note || "your request");
    return m;
  }, [requests.data]);

  const incoming = (activity.data?.payments ?? []).filter((p) => p.direction === "in");
  // The last visit, read once per account before this visit marks everything seen.
  const lastVisit = useRef<{ id: string; block: number } | null>(null);
  if (user && lastVisit.current?.id !== user.id) lastVisit.current = { id: user.id, block: seenBlock(user.id) };
  const seen = lastVisit.current?.block ?? Infinity;
  const top = incoming[0]?.blockNumber ?? 0;
  useEffect(() => {
    if (user && top) markSeen(user.id, top);
  }, [user, top]);

  if (!user) return <CheckingSession />;
  const fresh = incoming.filter((p) => p.blockNumber > seen);
  const earlier = incoming.filter((p) => p.blockNumber <= seen);
  const received = (p: ActivityItem) => (Number(p.fee) > 0 ? subAmounts(p.amount, p.fee) : p.amount);
  const names = [...new Set(fresh.map(counterpartyName))];

  return (
    <Screen
      tabs={{ business: user.role === "business" }}
      band={
        <>
          <NavRow title="Notifications" back="/" />
          <MoneyCard
            title="Since your last visit"
            tag={fresh.length ? `${fresh.length} new` : "All caught up"}
            label="Money in"
            foot={names.length ? <>From <b>{names.slice(0, 2).join(", ")}</b>{names.length > 2 ? ` +${names.length - 2}` : ""}</> : "Nothing new yet"}
            footRight={`${fresh.length} payment${fresh.length === 1 ? "" : "s"}`}
          >
            <Balance amount={sumAmounts(fresh.map(received))} />
          </MoneyCard>
          <AlertsBar />
        </>
      }
    >
      <ErrorBox>{activity.error}</ErrorBox>
      {activity.loading && !activity.data ? null : incoming.length ? (
        <>
          {fresh.length > 0 && (
            <>
              <div className="section-head">
                <h2>New</h2>
              </div>
              <div className="list">
                {fresh.map((p) => (
                  <NoteRow key={p.id} p={p} amount={received(p)} request={requestFor.get(p.txHash.toLowerCase())} />
                ))}
              </div>
            </>
          )}
          {earlier.length > 0 && (
            <>
              <div className="section-head">
                <h2>Earlier</h2>
              </div>
              <div className="list">
                {earlier.map((p) => (
                  <NoteRow key={p.id} p={p} amount={received(p)} request={requestFor.get(p.txHash.toLowerCase())} />
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="empty">
          <span className="ic">
            <BellIcon size={20} />
          </span>
          <p>When someone pays you, it shows up here. Share your pay link or QR code from Request to get started.</p>
          <Link href="/request" className="btn small">
            Request money
          </Link>
        </div>
      )}
    </Screen>
  );
}

function NoteRow({ p, amount, request }: { p: ActivityItem; amount: string; request?: string }) {
  const sale = p.productId !== "0";
  const sub = p.productId === "0" && Number(p.fee) > 0;
  const note = readableNote(p);
  const what = sale ? "Bought from your store" : sub ? "Paid their subscription" : request ? `Paid “${request}”` : note ? note : "Sent you money";
  return (
    <Link href={`/receipt/${p.id}`} className="txrow">
      <Avatar name={p.counterpartyUsername ?? p.counterparty.slice(2)} />
      <div className="min0">
        <div className="t">{counterpartyName(p)}</div>
        <div className="s">{what}</div>
      </div>
      <span className="amt in">+{moneyText(amount)}</span>
    </Link>
  );
}
