"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { AlertsPrompt } from "@/components/Alerts";
import { BellIcon } from "@/components/Icons";
import { counterpartyName, readableNote } from "@/components/TxRow";
import { Avatar, CheckingSession, ErrorBox, NavRow, Screen } from "@/components/ui";
import { api, type ActivityItem } from "@/lib/api";
import { moneyText, subAmounts } from "@/lib/format";
import { markSeen, seenBlock } from "@/lib/seen";
import { useLoad, useRequireUser } from "@/lib/session";

/**
 * Notifications: money that came in (payments, request payments, store sales, subscription
 * charges), newest first, with what's new since the last visit marked. Opening this screen marks
 * everything as seen. At the top, a prompt to turn on payment alerts while they're off.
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
  // Read the last visit once, before this visit marks everything seen.
  const lastVisit = useRef<{ id: string; block: number } | null>(null);
  if (user && lastVisit.current?.id !== user.id) lastVisit.current = { id: user.id, block: seenBlock(user.id) };
  const seen = lastVisit.current?.block ?? Infinity;
  const top = incoming[0]?.blockNumber ?? 0;
  useEffect(() => {
    if (user && top) markSeen(user.id, top);
  }, [user, top]);

  if (!user) return <CheckingSession />;
  const fresh = incoming.filter((p) => p.blockNumber > seen).length;

  return (
    <Screen
      tabs={{ business: user.role === "business" }}
      band={
        <>
          <NavRow title="Notifications" back="/" />
          <p className="band-line">{fresh ? `${fresh} new since your last visit` : "You're all caught up"}</p>
        </>
      }
    >
      <AlertsPrompt />
      <ErrorBox>{activity.error}</ErrorBox>
      {activity.loading && !activity.data ? null : incoming.length ? (
        <div className="list">
          {incoming.map((p) => (
            <NoteRow key={p.id} p={p} fresh={p.blockNumber > seen} request={requestFor.get(p.txHash.toLowerCase())} />
          ))}
        </div>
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

function NoteRow({ p, fresh, request }: { p: ActivityItem; fresh: boolean; request?: string }) {
  const from = counterpartyName(p);
  const sale = p.productId !== "0";
  const sub = p.productId === "0" && Number(p.fee) > 0;
  const got = moneyText(Number(p.fee) > 0 ? subAmounts(p.amount, p.fee) : p.amount);
  const title = sale ? `New sale from ${from}` : sub ? `${from} paid their subscription` : request ? `${from} paid “${request}”` : `${from} sent you money`;
  const note = readableNote(p);
  return (
    <Link href={`/receipt/${p.id}`} className={`txrow note-row${fresh ? " fresh" : ""}`}>
      <Avatar name={p.counterpartyUsername ?? p.counterparty.slice(2)} />
      <div className="min0">
        <div className="t">{title}</div>
        <div className="s">{note || (fresh ? "New" : "Tap for the receipt")}</div>
      </div>
      <span className="amt in">+{got}</span>
      {fresh && <span className="note-dot" aria-label="New" />}
    </Link>
  );
}
