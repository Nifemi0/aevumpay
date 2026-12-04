"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { avatarColor, initials, money } from "@/lib/format";
import { ActivityIcon, BackIcon, CheckIcon, ChevronIcon, CopyIcon, HomeIcon, LOOP_PATH, StoreIcon, UserIcon } from "./Icons";

/** Inline size for a `.bal` number; wider screens scale it up from this base. */
export function balSize(px: number, extra: CSSProperties = {}): CSSProperties {
  return { ["--bal-size" as string]: `${px}px`, ...extra } as CSSProperties;
}

/** "$248" at full size, ".50" at 55%. The signature number of the app. */
export function Balance({ amount, size = 56 }: { amount: string; size?: number }) {
  const m = money(amount);
  return (
    <span className="bal" style={balSize(size)}>
      {m.dollars}
      <span className="c">{m.cents}</span>
    </span>
  );
}

export function Avatar({ name, size = "" }: { name: string; size?: "" | "lg" | "xl" }) {
  return (
    <span className={`av ${size}`} style={{ background: avatarColor(name) }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

/** Avatar + @handle + a secondary line. How a person appears everywhere. */
export function Who({ name, sub, size = "" }: { name: string; sub?: ReactNode; size?: "" | "lg" }) {
  return (
    <div className="who">
      <Avatar name={name} size={size} />
      <div className="min0">
        <div className="name">{name}</div>
        {sub && <div className="sub">{sub}</div>}
      </div>
    </div>
  );
}

export function StatusPill({ status }: { status: "ok" | "wait" | "bad" }) {
  const label = status === "ok" ? "Confirmed" : status === "wait" ? "Pending" : "Failed";
  return <span className={`pill ${status}`}>{label}</span>;
}

export function BackButton({ href }: { href?: string }) {
  const router = useRouter();
  if (href) {
    return (
      <Link href={href} className="round" aria-label="Back">
        <BackIcon size={16} />
      </Link>
    );
  }
  return (
    <button type="button" className="round" aria-label="Back" onClick={() => (history.length > 1 ? router.back() : router.push("/"))}>
      <BackIcon size={16} />
    </button>
  );
}

/** Title row on the frame. `back={false}` for tab screens (Home, Activity, Store, Profile). */
export function NavRow({ title, back, right }: { title: string; back?: string | false; right?: ReactNode }) {
  return (
    <div className="nav-row">
      {back === false ? <span /> : <BackButton href={back} />}
      <h1>{title}</h1>
      {right ?? <span />}
    </div>
  );
}

export function TabBar({ business }: { business: boolean }) {
  const pathname = usePathname();
  // Light up the tapped tab at once, before the next screen has mounted.
  const [going, setGoing] = useState<string | null>(null);
  useEffect(() => setGoing(null), [pathname]);
  const here = going ?? pathname;
  const tabs = [
    { href: "/", label: "Home", icon: <HomeIcon size={20} /> },
    { href: "/activity", label: "Activity", icon: <ActivityIcon size={20} /> },
    ...(business ? [{ href: "/store", label: "Store", icon: <StoreIcon size={20} /> }] : []),
    { href: "/profile", label: "Profile", icon: <UserIcon size={20} /> },
  ];
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-label={t.label} aria-current={here === t.href ? "page" : undefined} onClick={() => setGoing(t.href)}>
          {t.icon}
          <span className="tl" aria-hidden="true">
            {t.label}
          </span>
        </Link>
      ))}
    </nav>
  );
}

export function Toast({ text, onDone }: { text: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(onDone, 1800);
    return () => clearTimeout(t);
  }, [text, onDone]);
  if (!text) return null;
  return (
    <div className="toast" role="status">
      {text}
    </div>
  );
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function CopyButton({ text, label, className = "round", children }: { text: string; label: string; className?: string; children?: ReactNode }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }
      }}
    >
      {done ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
      {children && <span>{done ? "Copied" : children}</span>}
    </button>
  );
}

/**
 * The loading indicator everywhere on the site: the AevumPay loop with a bright stretch travelling
 * around it. `label` is read by screen readers; leave it out when the text next to it says enough.
 */
export function Spinner({ size = 18, label, style, className = "" }: { size?: number; label?: string; style?: CSSProperties; className?: string }) {
  return (
    <svg
      className={`spinner ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={LOOP_PATH} className="spinner-track" />
      <path d={LOOP_PATH} className="spinner-run" pathLength={100} />
    </svg>
  );
}

/** `caption` shows under the spinner (and is what screen readers and agents read). */
export function Loading({ label = "Loading", caption }: { label?: string; caption?: string }) {
  return (
    <div className="loading" role="status">
      <Spinner size={44} />
      {caption ? <span className="loading-caption">{caption}</span> : <span className="sr-only">{label}</span>}
    </div>
  );
}

/** For screens that need you signed in, while that's being checked. */
export const CheckingSession = () => <Loading caption="Checking your session…" />;

export function ErrorBox({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="error" role="alert">
      <span className="error-ic" aria-hidden="true">
        !
      </span>
      <span>{children}</span>
    </p>
  );
}

/** The black band on top (title row, lime card, round actions), the light panel under it. Every screen uses this. */
export function Screen({ band, children, bandClass = "", tabs }: { band: ReactNode; children: ReactNode; bandClass?: string; tabs?: { business: boolean } }) {
  return (
    <>
      <div className="screen">
        <header className={`band ${bandClass}`}>{band}</header>
        <main className="sheet">{children}</main>
      </div>
      {tabs && <TabBar business={tabs.business} />}
    </>
  );
}

export function SubmitButton({ busy, busyLabel, children, disabled }: { busy: boolean; busyLabel: string; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="submit" className="btn" disabled={busy || disabled}>
      {busy ? (
        <>
          <Spinner />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/**
 * The lime card that carries a screen's key fact. `title`/`tag` sit on top, `label` + `children`
 * (usually a <Balance>) in the middle, `foot`/`footRight` along the bottom.
 */
export function MoneyCard({
  title,
  tag,
  label,
  children,
  foot,
  footRight,
}: {
  title?: ReactNode;
  tag?: ReactNode;
  label?: ReactNode;
  children?: ReactNode;
  foot?: ReactNode;
  footRight?: ReactNode;
}) {
  return (
    <div className="lcard">
      {(title || tag) && (
        <div className="lcard-row">
          {title ? <span className="lcard-title">{title}</span> : <span />}
          {tag && <span className="lcard-tag">{tag}</span>}
        </div>
      )}
      {(label || children) && (
        <div className="stack-xs">
          {label && <span className="lcard-label">{label}</span>}
          {children}
        </div>
      )}
      {(foot || footRight) && (
        <div className="lcard-row">
          <span className="lcard-foot">{foot}</span>
          {footRight && <span className="lcard-foot">{footRight}</span>}
        </div>
      )}
    </div>
  );
}

/** A settings-style row on a white card: icon, title + line, chevron. `danger` turns it red. */
export function SetRow({
  href,
  onClick,
  icon,
  title,
  sub,
  danger,
}: {
  href?: string;
  onClick?: () => void;
  icon: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  danger?: boolean;
}) {
  const body = (
    <>
      <span className="ic" aria-hidden="true">
        {icon}
      </span>
      <span className="stack-xs min0">
        <span className="t">{title}</span>
        {sub && <span className="s">{sub}</span>}
      </span>
      {!danger && (
        <span className="chev" aria-hidden="true">
          <ChevronIcon size={18} />
        </span>
      )}
    </>
  );
  const cls = `setrow${danger ? " danger" : ""}`;
  if (href) {
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick}>
      {body}
    </button>
  );
}
