import Link from "next/link";
import type { ActivityItem } from "@/lib/api";
import { moneyText, shortAddr, subAmounts } from "@/lib/format";
import { loadLocalReceipt } from "@/lib/receipts";
import { Avatar } from "./ui";

export function counterpartyName(p: Pick<ActivityItem, "counterparty" | "counterpartyUsername">): string {
  return p.counterpartyUsername ? `@${p.counterpartyUsername}` : shortAddr(p.counterparty);
}

/**
 * The note to show under a payment, if there is a readable one. On-chain the note is often only a
 * hash (0x + hex), which means nothing to a person, so fall back to the note this browser saved
 * when it sent the payment, or to nothing.
 */
export function readableNote(p: Pick<ActivityItem, "id" | "memo">): string {
  const memo = (p.memo ?? "").trim();
  if (memo && !/^0x[0-9a-f]*$/i.test(memo)) return memo;
  if (typeof window === "undefined") return "";
  return loadLocalReceipt(p.id)?.note?.trim() ?? "";
}

export function TxRow({ p }: { p: ActivityItem }) {
  const name = counterpartyName(p);
  const note = readableNote(p);
  // A fee with no product means a subscription charge (person-to-person payments are free).
  const isSubscription = p.productId === "0" && Number(p.fee) > 0;
  const kind = p.productId !== "0"
    ? p.direction === "in" ? "Store sale" : "Store purchase"
    : isSubscription
      ? p.direction === "in" ? "Subscription payment" : "Subscription"
      : p.direction === "in" ? "Received" : "Sent";
  return (
    <Link href={`/receipt/${p.id}`} className="txrow">
      <Avatar name={p.counterpartyUsername ?? p.counterparty.slice(2)} />
      <div className="min0">
        <div className="t">{name}</div>
        <div className="s">
          {note ? `${note} · ${kind}` : kind}
        </div>
      </div>
      <span className={`amt ${p.direction}`}>
        {p.direction === "in" ? "+" : "−"}
        {/* A merchant sees what actually arrived: the price minus the 0.5% store fee. */}
        {moneyText(p.direction === "in" && Number(p.fee) > 0 ? subAmounts(p.amount, p.fee) : p.amount)}
      </span>
    </Link>
  );
}

export function TxSkeleton() {
  return (
    <div className="list" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="txrow">
          <span className="skeleton av" />
          <div className="stack-sm">
            <div className="skeleton w-50" />
            <div className="skeleton sm w-35" />
          </div>
          <div className="skeleton w-56" />
        </div>
      ))}
    </div>
  );
}
