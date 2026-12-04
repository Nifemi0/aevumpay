"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRightIcon, BagIcon, BellIcon, CheckIcon, ExternalIcon, KeyIcon, LogoMark, ScanIcon } from "./Icons";
import { Avatar, Balance } from "./ui";

/**
 * The signed-out home. One dark page in the app's black frame, built like a product poster:
 *   a glowing horizon with the lime wallet card standing on it, three steps, the problem in
 *   numbers, a bento of what you can do, a place to claim a name, and a footer that ends on the
 *   wordmark. Hairline rules frame the column, like the app's own frame.
 * Motion is a calm fade-up as each block comes into view, and none at all with reduced motion.
 * Without JavaScript every block is simply visible (the page is also read by search engines and
 * AI agents).
 *
 * Ada, Kemi and the amounts are examples. The receipt is a real payment on Aevum testnet.
 */

const REAL_TX = "0xf6f41958075d3f5a9093929569ddcb5798762e2e8c1f013f75a53736bcc5049b";
const EXPLORER = `https://explorer-test.qday.info/tx/${REAL_TX}`;
const X_URL = "https://x.com/Love_Light_11";
const REPO_URL = "https://github.com/Nifemi0/aevumpay";
const CONTRACT_URL = "https://explorer-test.qday.info/address/0xAA36d954e8930FFe29078bDF67975534A31895F7";

export function Landing() {
  const [claim, setClaim] = useState("");
  const router = useRouter();
  const claimName = claim.trim().replace(/^@/, "").toLowerCase().replace(/[^a-z0-9_.]/g, "");
  const root = useReveal();

  return (
    <div className="lp" ref={root}>
      <nav className="lp-nav" aria-label="Main">
        <div className="lp-wrap lp-nav-in">
          <Link href="/" className="lp-brand">
            <span className="lp-mark">
              <LogoMark size={20} />
            </span>
            AevumPay
          </Link>
          <div className="lp-links">
            <a href="#how">How it works</a>
            <a href="#why">Why AevumPay</a>
            <a href="#product">Product</a>
            <Link href="/developers">Developers</Link>
          </div>
          <div className="lp-nav-cta">
            <Link href="/login" className="lp-login">
              Log in
            </Link>
            <Link href="/signup" className="lp-btn lp-btn-light lp-btn-sm">
              Get your @name <ArrowRightIcon size={15} />
            </Link>
          </div>
        </div>
      </nav>

      {/* ---------------- the horizon ---------------- */}
      <header className="lp-hero">
        <div className="lp-sky" aria-hidden="true">
          <span className="lp-glow" />
          <span className="lp-ground" />
          <span className="lp-grain" />
        </div>
        <div className="lp-wrap lp-hero-in">
          <div className="lp-word rv">
            <span className="lp-word-mark" aria-hidden="true">
              <LogoMark size={64} />
            </span>
            <span className="lp-word-text">AevumPay</span>
          </div>
          <p className="lp-tag rv">Money, sent like a text.</p>

          <div className="lp-stand rv" aria-hidden="true">
            <WalletCard name="ada" amount="1,284.50" />
            <span className="lp-float lp-float-a">
              <span className="lp-float-ic">
                <CheckIcon size={12} />
              </span>
              +$12.00 from @kemi
            </span>
            <span className="lp-float lp-float-b">$0.00 gas · ~1s</span>
          </div>
        </div>
        <div className="lp-wrap lp-hero-foot">
          <h1 className="rv">
            Pay anyone by <span className="lp-at">@name</span>. No 0x addresses. No gas. No waiting.
          </h1>
          <div className="lp-hero-side rv">
            <p>
              Send digital dollars to a username, sell with a link, and let your AI assistant pay within limits you set. Your key never leaves your
              device.
            </p>
            <div className="lp-ctas">
              <Link href="/signup" className="lp-btn lp-btn-light">
                Claim your @name
              </Link>
              <a href="#how" className="lp-btn lp-btn-line">
                How it works
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* ---------------- three steps ---------------- */}
      <section id="how" className="lp-sec lp-how" aria-labelledby="how-h">
        <div className="lp-wrap">
          <span className="lp-kicker rv">How it works</span>
          <h2 id="how-h" className="lp-h2 rv">
            Three steps. <em>Not one wallet address.</em>
          </h2>
          <div className="lp-steps">
            <Step n="01" tone="moss" title="Claim your @name." text="Pick a username. Your wallet is made in your browser, in under a minute.">
              <div className="lp-mini lp-mini-claim">
                <span className="lp-mini-k">Username</span>
                <div className="lp-mini-row">
                  <b>@ada</b>
                  <span className="lp-pill">Available</span>
                </div>
              </div>
            </Step>
            <Step n="02" tone="lime" title="Send like a text." text="Type their @name and an amount. It lands in about a second, with no gas.">
              <div className="lp-mini">
                <div className="lp-mini-row">
                  <Avatar name="kemi" />
                  <b>@kemi</b>
                  <span className="lp-ok">
                    <CheckIcon size={11} />
                  </span>
                </div>
                <Balance amount="12.00" size={40} />
              </div>
            </Step>
            <Step n="03" tone="dusk" title="Get paid anywhere." text="Share a pay link, show a QR code, or open a shop. It all lands in your wallet.">
              <div className="lp-mini lp-mini-qr">
                <span className="lp-qr" aria-hidden="true">
                  <ScanIcon size={34} />
                </span>
                <span className="lp-mini-link">aevumpay/pay/ada</span>
              </div>
            </Step>
          </div>
        </div>
      </section>

      <div className="lp-strip" aria-label="Built on">
        <div className="lp-wrap lp-strip-in">
          <span className="lp-strip-k">Built on</span>
          <span>
            <i className="lp-dot" /> QDay Aevum
          </span>
          <span>
            <i className="lp-dot lp-dot-lime" /> tUSD8 dollars
          </span>
          <span>
            <i className="lp-dot lp-dot-ink" /> MCP for AI agents
          </span>
        </div>
      </div>

      {/* ---------------- the problem ---------------- */}
      <section id="why" className="lp-sec" aria-labelledby="why-h">
        <div className="lp-wrap">
          <span className="lp-kicker rv">The problem</span>
          <h2 id="why-h" className="lp-h2 lp-h2-wide rv">
            Crypto payments still start with a 42-character address. <em>Most people stop right there.</em>
          </h2>
          <div className="lp-stats">
            <div className="lp-stat rv">
              <b>42</b>
              <p>characters in a wallet address, typed perfectly. One wrong one and the money is gone for good.</p>
            </div>
            <div className="lp-stat rv">
              <b>$0.00</b>
              <p>gas on every AevumPay payment. Sending $1 costs $1, and it settles in about a second.</p>
            </div>
            <div className="lp-stat rv">
              <b>0.5%</b>
              <p>per sale for shops, and nothing at all between people. Card checkouts often take 2.9% plus a fixed fee.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- the product ---------------- */}
      <section id="product" className="lp-sec" aria-labelledby="product-h">
        <div className="lp-wrap">
          <span className="lp-kicker rv">The product</span>
          <h2 id="product-h" className="lp-h2 lp-h2-wide rv">
            One @name. <em>Send, sell, subscribe, and let your AI pay. Everything else is our job.</em>
          </h2>
          <div className="lp-bento">
            <article className="lp-tile lp-tile-wide lp-tile-moss rv">
              <div className="lp-tile-text">
                <h3>Know the second you&apos;re paid.</h3>
                <p>A bell on your Home and a note the moment money lands. Turn on alerts and your phone tells you too.</p>
              </div>
              <div className="lp-notes" aria-hidden="true">
                <Note icon={<BellIcon size={14} />} title="+$12.00 from @kemi" sub="2 loaves · just now" />
                <Note title="@tunde paid your request" sub="Croissants · $6.50 · 2m" />
                <Note title="New sale: Sourdough loaf" sub="$5.97 after fees · 9m" />
              </div>
            </article>

            <article className="lp-tile lp-tile-dusk rv">
              <div className="lp-tile-text">
                <h3>Your shop, in a link.</h3>
                <p>One link per product, paid straight to your wallet.</p>
              </div>
              <div className="lp-product" aria-hidden="true">
                <span className="lp-product-img">
                  <BagIcon size={18} />
                </span>
                <div>
                  <b>Sourdough loaf</b>
                  <span>@ada</span>
                </div>
                <Balance amount="6.00" size={22} />
              </div>
            </article>

            <article className="lp-tile lp-tile-plain rv">
              <div className="lp-tile-text">
                <h3>Your AI gets a budget, not your keys.</h3>
                <p>$20 a week, $5 max per order. The contract enforces it, and you can revoke it anytime.</p>
              </div>
              <div className="lp-budget" aria-hidden="true">
                <div className="lp-budget-head">
                  <span>Kitchen assistant</span>
                  <b>$14 of $20</b>
                </div>
                <span className="lp-meter">
                  <i style={{ width: "70%" }} />
                </span>
                <span className="lp-refused">✕ $30 order refused by the contract</span>
              </div>
            </article>

            <article className="lp-tile lp-tile-wide lp-tile-plain lp-tile-receipt rv">
              <div className="lp-tile-text">
                <h3>Every payment is a receipt.</h3>
                <p>
                  No owner, no back door. Only your key can move your money, and every payment is public on Aevum.{" "}
                  <a href={EXPLORER} target="_blank" rel="noreferrer">
                    See a real one <ExternalIcon size={13} />
                  </a>
                </p>
              </div>
              <a className="lp-receipt" href={EXPLORER} target="_blank" rel="noreferrer" aria-label="A real AevumPay receipt on the Aevum explorer">
                <span className="lp-receipt-top">
                  <span>@aevumcafe</span>
                  <span>Confirmed</span>
                </span>
                <span className="lp-receipt-amt">
                  −0.50 <small>tUSD8</small>
                </span>
                <span className="lp-receipt-rows">
                  <span>
                    <i>Block</i> 3,947,023
                  </span>
                  <span>
                    <i>Tx</i> 0xf6f4…049b
                  </span>
                  <span>
                    <i>Network fee</i> $0.00
                  </span>
                </span>
              </a>
            </article>
          </div>
        </div>
      </section>

      {/* ---------------- claim a name ---------------- */}
      <section className="lp-claim" id="claim" aria-labelledby="claim-h">
        <div className="lp-wrap lp-claim-in">
          <div className="rv">
            <span className="lp-kicker">Free to claim</span>
            <h2 id="claim-h" className="lp-h2">
              Your <span className="lp-at">@name</span> is waiting.
            </h2>
          </div>
          <form
            className="lp-claim-form rv"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(claimName ? `/signup?username=${encodeURIComponent(claimName)}` : "/signup");
            }}
          >
            <label htmlFor="claim-name" className="sr-only">
              Your username
            </label>
            <span className="lp-claim-at">@</span>
            <input
              id="claim-name"
              value={claim}
              onChange={(e) => setClaim(e.target.value)}
              placeholder="yourname"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              maxLength={24}
            />
            <button type="submit" className="lp-btn lp-btn-lime">
              Claim it
            </button>
          </form>
          <Link href="/signup" className="lp-claim-shop rv">
            Running a business? Open a shop →
          </Link>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-grid">
          <div className="lp-footer-brand">
            <Link href="/" className="lp-brand">
              <span className="lp-mark">
                <LogoMark size={20} />
              </span>
              AevumPay
            </Link>
            <p>Payments by @name, on QDay Aevum.</p>
            <a className="lp-social" href={X_URL} target="_blank" rel="noreferrer" aria-label="AevumPay on X (@Love_Light_11)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43z" />
              </svg>
              @Love_Light_11
            </a>
          </div>
          <nav aria-label="Product">
            <b>Product</b>
            <a href="#how">How it works</a>
            <a href="#why">Why AevumPay</a>
            <Link href="/signup">Open a shop</Link>
          </nav>
          <nav aria-label="Account">
            <b>Account</b>
            <Link href="/signup">Create account</Link>
            <Link href="/login">Log in</Link>
          </nav>
          <nav aria-label="Proof">
            <b>On-chain</b>
            <a href={CONTRACT_URL} target="_blank" rel="noreferrer">
              Contract ↗
            </a>
            <a href={EXPLORER} target="_blank" rel="noreferrer">
              A real receipt ↗
            </a>
          </nav>
          <nav aria-label="Developers">
            <b>Developers</b>
            <Link href="/developers">Developer docs</Link>
            <Link href="/developers#mcp">Connect an AI assistant</Link>
            <a href="/llms.txt">For AI agents (llms.txt)</a>
            <a href="/llms-full.txt">Agent guide</a>
            <a href={`${REPO_URL}/blob/main/docs/API.md`} target="_blank" rel="noreferrer">
              API docs ↗
            </a>
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              Source code ↗
            </a>
          </nav>
        </div>
        <div className="lp-wrap lp-bigword" aria-hidden="true">
          AevumPay
        </div>
        <div className="lp-wrap lp-fine">
          <span>Testnet only. Test dollars have no real-world value.</span>
          <a href="#top" onClick={(e) => (e.preventDefault(), window.scrollTo({ top: 0, behavior: "smooth" }))}>
            Back to top ↑
          </a>
        </div>
      </footer>
    </div>
  );
}

/** The app's lime wallet card, as it stands on the horizon. */
function WalletCard({ name, amount }: { name: string; amount: string }) {
  const [whole, cents] = amount.split(".");
  return (
    <div className="lp-card">
      <div className="lp-card-row">
        <span className="lp-card-title">AevumPay</span>
        <span className="lp-card-tag">tUSD8</span>
      </div>
      <div>
        <span className="lp-card-label">Balance</span>
        <span className="lp-card-bal">
          ${whole}
          <span>.{cents}</span>
        </span>
      </div>
      <div className="lp-card-row">
        <b>@{name}</b>
        <span>Aevum testnet</span>
      </div>
    </div>
  );
}

function Step({ n, tone, title, text, children }: { n: string; tone: "moss" | "lime" | "dusk"; title: string; text: string; children: ReactNode }) {
  return (
    <article className={`lp-step lp-step-${tone} rv`}>
      <span className="lp-step-n">{n}</span>
      <h3>{title}</h3>
      <p>{text}</p>
      <div className="lp-step-art" aria-hidden="true">
        {children}
      </div>
      <Link href="/signup" className="lp-step-go" aria-label={`${title} Create an account`}>
        <ArrowRightIcon size={16} />
      </Link>
    </article>
  );
}

function Note({ icon, title, sub }: { icon?: ReactNode; title: string; sub: string }) {
  return (
    <div className="lp-note">
      <span className="lp-note-ic">{icon ?? <LogoMark size={13} />}</span>
      <div>
        <b>{title}</b>
        <span>{sub}</span>
      </div>
    </div>
  );
}

/** Fade each `.rv` block up as it scrolls into view. Off (everything visible) without JS or with reduced motion. */
function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>(".rv"));
    const vh = window.innerHeight;
    // Whatever is already on screen shows straight away (staggered), the rest waits for its turn.
    items.forEach((it) => {
      const top = it.getBoundingClientRect().top;
      if (top > vh) it.classList.add("rv-wait");
    });
    el.classList.add("lp-anim");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.remove("rv-wait");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    items.forEach((it) => it.classList.contains("rv-wait") && io.observe(it));
    return () => io.disconnect();
  }, []);
  return ref;
}
