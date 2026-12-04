"use client";

import Link from "next/link";
import { useCallback } from "react";
import { Landing } from "@/components/Landing";
import { ActivityIcon, ArrowRightIcon, BellIcon, DownCircleIcon, PlusIcon, ScanIcon, UpCircleIcon } from "@/components/Icons";
import { TopUp } from "@/components/TopUp";
import { TxRow, TxSkeleton } from "@/components/TxRow";
import { Avatar, Balance, ErrorBox, MoneyCard, Screen } from "@/components/ui";
import { AEVUM_CHAIN_ID, api, type User } from "@/lib/api";
import { moneyText } from "@/lib/format";
import { seenBlock } from "@/lib/seen";
import { useLoad, useSession } from "@/lib/session";

export default function IndexPage() {
  const { status, user } = useSession();
  // While the session is being checked (and on the server) this is the landing page, so its full
  // text is in the HTML for visitors, search engines and AI agents that don't run JavaScript.
  // A signed-in browser hides it until Home takes over (see the `has-session` script in layout).
  if (status === "loading" || status === "out" || !user) return <Landing />;
  return <Home user={user} />;
}

function Home({ user }: { user: User }) {
  const { chainId } = useSession();
  const balance = useLoad(() => api.balance(), [user.id]);
  const activity = useLoad(() => api.activity(5), [user.id]);
  const subs = useLoad(() => api.subscriptions(), [user.id]);
  const pastDue = (subs.data?.asSubscriber ?? []).filter((s) => s.pastDue);
  const business = user.role === "business";
  const refresh = useCallback(() => {
    balance.reload();
    activity.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const payments = activity.data?.payments ?? [];
  // A dot on the bell for money that arrived since Notifications was last opened.
  const seen = seenBlock(user.id);
  const unread = payments.some((p) => p.direction === "in" && p.blockNumber > seen);
  const offAevum = chainId !== null && chainId !== AEVUM_CHAIN_ID;
  const network = chainId === AEVUM_CHAIN_ID ? "Aevum testnet" : offAevum ? "Development chain" : "";

  return (
    <Screen
      tabs={{ business }}
      band={
        <>
          <div className="spread">
            <Link href="/profile" className="who nolink" aria-label="Your profile">
              <Avatar name={user.username} size="lg" />
              <div>
                <div className="sub">{greeting()}</div>
                <div className="name">{user.username}</div>
              </div>
            </Link>
            <div className="row-sm">
              <Link href="/scan" className="round" aria-label="Scan a QR code to pay">
                <ScanIcon size={20} />
              </Link>
              <Link href="/notifications" className="round bell" aria-label={unread ? "Notifications, new payments" : "Notifications"}>
                <BellIcon size={20} />
                {unread && <span className="bell-dot" aria-hidden="true" />}
              </Link>
            </div>
          </div>
          <MoneyCard
            title="AevumPay"
            tag="tUSD8"
            label="Balance"
            foot={<b>@{user.username}</b>}
            footRight={network || (business ? "Business" : "Personal")}
          >
            {balance.data ? <Balance amount={balance.data.balance} /> : <span className="bal dim">$—</span>}
          </MoneyCard>
          <nav className="actionbar" aria-label="Actions">
            <Link href="/send">
              <span className="ic">
                <UpCircleIcon size={22} />
              </span>
              Send
            </Link>
            <Link href="/request">
              <span className="ic">
                <DownCircleIcon size={22} />
              </span>
              Request
            </Link>
            <Link href="/topup">
              <span className="ic">
                <PlusIcon size={22} />
              </span>
              Add money
            </Link>
          </nav>
        </>
      }
    >
      {offAevum && (
        <p className="error" role="status">
          This server isn&apos;t on Aevum testnet (it&apos;s on chain {chainId}). Payments here won&apos;t show on the Aevum explorer.
        </p>
      )}
      {pastDue.length > 0 && (
        <Link href="/subscriptions" className="error nolink" role="alert">
          {pastDue.length === 1
            ? `Your ${pastDue[0]!.merchantUsername ? `@${pastDue[0]!.merchantUsername} ` : ""}subscription payment of ${moneyText(pastDue[0]!.amount)} didn't go through. Add funds to keep it. ›`
            : `${pastDue.length} subscription payments didn't go through. Add funds to keep them. ›`}
        </Link>
      )}
      <div className="section-head">
        <h2>Recent activity</h2>
        {payments.length > 0 && (
          <Link href="/activity" className="round sm" aria-label="See all activity">
            <ArrowRightIcon size={20} />
          </Link>
        )}
      </div>
      <ErrorBox>{balance.error || activity.error}</ErrorBox>
      {activity.loading && !activity.data ? (
        <TxSkeleton />
      ) : payments.length ? (
        <div className="list">
          {payments.map((p) => (
            <TxRow key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <span className="ic">
            <ActivityIcon size={20} />
          </span>
          <p>No payments yet. Add some test dollars, then send your first payment to a friend&apos;s @username.</p>
          <TopUp onDone={refresh} />
        </div>
      )}
      {payments.length > 0 && balance.data && Number(balance.data.balance) < 5 && <TopUp onDone={refresh} compact />}
    </Screen>
  );
}

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
