"use client";

import { ActivityIcon } from "@/components/Icons";
import { TopUp } from "@/components/TopUp";
import { TxRow, TxSkeleton } from "@/components/TxRow";
import { useState } from "react";
import { Balance, CheckingSession, ErrorBox, MoneyCard, NavRow, Screen } from "@/components/ui";
import { api } from "@/lib/api";
import { moneyText, sumAmounts as sum } from "@/lib/format";
import { useLoad, useRequireUser } from "@/lib/session";

export default function ActivityPage() {
  const user = useRequireUser();
  const activity = useLoad(user ? () => api.activity(200) : null, [user?.id]);
  const [show, setShow] = useState<"all" | "in" | "out">("all");
  if (!user) return <CheckingSession />;

  const all = activity.data?.payments ?? [];
  const payments = show === "all" ? all : all.filter((p) => p.direction === show);
  const inTotal = sum(all.filter((p) => p.direction === "in").map((p) => p.amount));
  const outTotal = sum(all.filter((p) => p.direction === "out").map((p) => p.amount));
  const net = Number(inTotal) - Number(outTotal);

  return (
    <Screen
      tabs={{ business: user.role === "business" }}
      band={
        <>
          <NavRow title="Activity" back={false} />
          <MoneyCard
            title="All time"
            tag={`${all.length} payment${all.length === 1 ? "" : "s"}`}
            label="Money in"
            foot={
              <>
                Money out <b>{moneyText(outTotal)}</b>
              </>
            }
            footRight={<b>Net {net >= 0 ? "+" : "−"}{moneyText(Math.abs(net).toFixed(2))}</b>}
          >
            <Balance amount={inTotal} />
          </MoneyCard>
          <div className="seg" role="group" aria-label="Show">
            {(["all", "in", "out"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)}>
                {k === "all" ? "All" : k === "in" ? "In" : "Out"}
              </button>
            ))}
          </div>
        </>
      }
    >
      <div className="section-head">
        <h2>{show === "all" ? "All payments" : show === "in" ? "Money in" : "Money out"}</h2>
        {activity.data && <span className="hint">{payments.length} on-chain</span>}
      </div>
      <ErrorBox>{activity.error}</ErrorBox>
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
          <p>Payments you send and receive show up here, each with its on-chain receipt.</p>
          <TopUp onDone={activity.reload} />
        </div>
      )}
    </Screen>
  );
}
