"use client";

import Link from "next/link";
import { BagIcon, RepeatIcon } from "@/components/Icons";
import { ErrorBox, Loading, NavRow, Screen, Who } from "@/components/ui";
import { api, type Plan, type Store } from "@/lib/api";
import { moneyText, normUsername, periodText } from "@/lib/format";
import { useLoad } from "@/lib/session";

/** Public storefront: what a customer sees from a shared shop link. */
export default function ShopClient({ username: raw, initialStore, initialPlans }: { username: string; initialStore: Store | null; initialPlans: { plans: Plan[] } | null }) {
  const username = normUsername(raw);
  const store = useLoad(() => api.store(username), [username], initialStore);
  const plans = useLoad(() => api.plans(username), [username], initialPlans);

  if (store.loading && !store.data) return <Loading />;
  const s = store.data;
  const products = s?.products.filter((p) => p.active) ?? [];

  return (
    <Screen
      band={
        <>
          <NavRow title="Shop" back={false} />
          <div className="lcard">
            <div className="lcard-row">
              <span className="lcard-title">Shop on AevumPay</span>
              <span className="lcard-tag">tUSD8</span>
            </div>
            {s ? <Who name={s.name} sub={`@${username}`} size="lg" /> : <h1 className="profile-name">@{username}</h1>}
            <span className="lcard-foot wrap">Pay by @name. No fees for you, no wallet address.</span>
          </div>
        </>
      }
    >
      {store.error ? (
        <ErrorBox>{/no store|unknown/i.test(store.error) ? `@${username} doesn't have a store yet.` : store.error}</ErrorBox>
      ) : (
        <>
          <div className="section-head">
            <h2>Products</h2>
            <span className="hint">Paid in tUSD8 · no fees</span>
          </div>
          {products.length ? (
            <div className="list">
              {products.map((p) => (
                <Link key={p.id} href={`/shop/${username}/${p.id}`} className="prod nolink">
                  <span className="img">
                    <BagIcon size={18} />
                  </span>
                  <div className="min0">
                    <div className="n">{p.name}</div>
                    <div className="p">{moneyText(p.price)}</div>
                  </div>
                  <span className="linkbtn">Buy</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty">
              <span className="ic">
                <BagIcon size={20} />
              </span>
              <p>Nothing for sale yet.</p>
            </div>
          )}
          {(plans.data?.plans ?? []).some((p) => p.active) && (
            <>
              <div className="section-head mt-2">
                <h2>Subscriptions</h2>
                <span className="hint">Cancel any time</span>
              </div>
              <div className="list">
                {plans.data!.plans
                  .filter((p) => p.active)
                  .map((p) => (
                    <Link key={p.id} href={`/subscribe/${p.id}`} className="prod nolink">
                      <span className="img">
                        <RepeatIcon size={18} />
                      </span>
                      <div className="min0">
                        <div className="n">{p.name}</div>
                        <div className="p">
                          {moneyText(p.amount)} {periodText(p.period)}
                        </div>
                      </div>
                      <span className="linkbtn">Subscribe</span>
                    </Link>
                  ))}
              </div>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
