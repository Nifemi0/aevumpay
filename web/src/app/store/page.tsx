"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BagIcon, ExternalIcon, PlusIcon, RepeatIcon, StoreIcon } from "@/components/Icons";
import { Balance, CheckingSession, CopyButton, ErrorBox, Loading, NavRow, Screen, SubmitButton } from "@/components/ui";
import { ApiError, api, type User } from "@/lib/api";
import { cleanAmount, isPositiveAmount, moneyText, subAmounts, sumAmounts } from "@/lib/format";
import { parseUnits } from "viem";
import { useLoad, useRequireUser, useSession } from "@/lib/session";
import { StorePlans } from "@/components/StorePlans";
import { signContractCall } from "@/lib/sign";

export default function StorePage() {
  const user = useRequireUser();
  if (!user) return <CheckingSession />;
  return <MyStore user={user} />;
}

function MyStore({ user }: { user: User }) {
  const store = useLoad(() => api.store(user.username), [user.id]);
  const activity = useLoad(() => api.activity(200), [user.id]);
  const [origin, setOrigin] = useState("");
  const [adding, setAdding] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);

  const noStore = store.error !== null && !store.data;
  if (store.loading && !store.data) return <Loading />;
  if (noStore) return <CreateStore user={user} onCreated={store.reload} loadError={store.error} />;
  const s = store.data!;

  const sales = (activity.data?.payments ?? []).filter((p) => p.direction === "in" && p.productId !== "0");
  const shopLink = `${origin}/shop/${user.username}`;

  return (
    <Screen
      tabs={{ business: user.role === "business" }}
      band={
        <>
          <NavRow title="Store" back={false} />
          <div className="lcard">
            <div className="lcard-row">
              <span className="lcard-title">{s.name}</span>
              <span className="lcard-tag">
                {sales.length} order{sales.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="stack-xs">
              <span className="lcard-label">Sales, after the 0.5% fee</span>
              <Balance amount={sumAmounts(sales.map((p) => subAmounts(p.amount, p.fee)))} />
            </div>
            <div className="lcard-row">
              <span className="lcard-foot mono">{shopLink.replace(/^https?:\/\//, "")}</span>
              <CopyButton text={shopLink} label="Copy shop link" />
            </div>
          </div>
          <nav className="actionbar" aria-label="Store actions">
            <button type="button" onClick={() => setAdding(true)}>
              <span className="ic">
                <PlusIcon size={22} />
              </span>
              Product
            </button>
            <a href="#plans">
              <span className="ic">
                <RepeatIcon size={22} />
              </span>
              Plans
            </a>
            <Link href={`/shop/${user.username}`}>
              <span className="ic">
                <ExternalIcon size={20} />
              </span>
              View shop
            </Link>
          </nav>
        </>
      }
    >
      <div className="section-head">
        <h2>Products</h2>
      </div>
      <ErrorBox>{store.error}</ErrorBox>
      {s.products.length ? (
        <div className="list">
          {s.products.map((p) => (
            <div key={p.id} className="prod">
              <span className="img">
                <BagIcon size={18} />
              </span>
              <div className="min0">
                <div className="n">{p.name}</div>
                <div className="p">
                  {moneyText(p.price)}
                  {!p.active && " · paused"}
                </div>
              </div>
              <CopyButton text={`${origin}/shop/${user.username}/${p.id}`} label={`Copy checkout link for ${p.name}`} className="linkbtn">
                Link
              </CopyButton>
            </div>
          ))}
        </div>
      ) : (
        !adding && (
          <div className="empty">
            <span className="ic">
              <BagIcon size={20} />
            </span>
            <p>Add your first product. Each one gets its own checkout link to share.</p>
          </div>
        )
      )}

      {adding ? (
        <AddProduct
          onCancel={() => setAdding(false)}
          onAdded={() => {
            setAdding(false);
            store.reload();
          }}
        />
      ) : (
        <button type="button" className="btn ghost" onClick={() => setAdding(true)}>
          <PlusIcon size={17} />
          Add product
        </button>
      )}
      <StorePlans user={user} />
    </Screen>
  );
}

function AddProduct({ onAdded, onCancel }: { onAdded: () => void; onCancel: () => void }) {
  const { account } = useSession();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !isPositiveAmount(price)) return setError("Give the product a name and a price above $0.");
    setBusy(true);
    setError(null);
    try {
      // The product belongs to the wallet that signs this call, so it is signed here, not by the server.
      const raw = await signContractCall(await account(), { functionName: "addProduct", args: [name.trim(), parseUnits(price, 6)] });
      await api.sendTx(raw);
      onAdded();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card">
      <h3 className="card-title">New product</h3>
      <div className="field">
        <label htmlFor="pname">Name</label>
        <input id="pname" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Sourdough loaf" required autoFocus />
      </div>
      <div className="field">
        <label htmlFor="pprice">Price</label>
        <div className="row">
          <span className="prefix">$</span>
          <input id="pprice" inputMode="decimal" value={price} onChange={(e) => setPrice(cleanAmount(e.target.value))} placeholder="12.50" required />
        </div>
      </div>
      <p className="hint">Products are saved on Aevum. Prices are in tUSD8.</p>
      <ErrorBox>{error}</ErrorBox>
      <SubmitButton busy={busy} busyLabel="Adding to Aevum…">
        Add product
      </SubmitButton>
      <button type="button" className="btn ghost" onClick={onCancel} disabled={busy}>
        Cancel
      </button>
    </form>
  );
}

function CreateStore({ user, onCreated, loadError }: { user: User; onCreated: () => void; loadError: string | null }) {
  const { account } = useSession();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // "No store" is the expected 404 here; anything else is a real error worth showing.
  const realError = loadError && !/no store|unknown owner/i.test(loadError) ? loadError : null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Give your store a name.");
    setBusy(true);
    setError(null);
    try {
      const raw = await signContractCall(await account(), { functionName: "createStore", args: [name.trim()] });
      await api.sendTx(raw);
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <Screen
      tabs={{ business: user.role === "business" }}
      band={
        <>
          <NavRow title="Store" back={false} />
          <div className="lcard">
            <div className="lcard-row">
              <span className="lcard-title">Open your store</span>
              <span className="round" aria-hidden="true">
                <StoreIcon size={18} />
              </span>
            </div>
            <span className="lcard-foot wrap">Customers pay you in tUSD8 straight to your wallet. No fees, no middleman.</span>
          </div>
        </>
      }
    >
      <form onSubmit={onSubmit} className="contents">
        <ErrorBox>{realError}</ErrorBox>
        <div className="field">
          <label htmlFor="sname">Store name</label>
          <input id="sname" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Bola's Bakery" required />
        </div>
        <p className="hint">
          Your shop will live at /shop/{user.username}.
        </p>
        <ErrorBox>{error}</ErrorBox>
        <div className="grow" />
        <SubmitButton busy={busy} busyLabel="Opening on Aevum…">
          Open store
        </SubmitButton>
      </form>
    </Screen>
  );
}
