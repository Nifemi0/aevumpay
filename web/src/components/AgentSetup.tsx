"use client";

import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "@/components/ui";

/** The local MCP server: it keeps the assistant's own key on the user's computer. */
const CONFIG = `{
  "mcpServers": {
    "aevumpay": {
      "command": "npx",
      "args": ["-y", "@aevumpay/mcp"]
    }
  }
}`;

const CLIENTS = {
  claude: {
    label: "Claude Code",
    where: "Run this in your terminal:",
    code: "claude mcp add aevumpay -- npx -y @aevumpay/mcp",
  },
  desktop: {
    label: "Claude app",
    where: "In Claude, open Settings → Developer → Edit config, paste this in, then restart Claude:",
    code: CONFIG,
  },
  cursor: {
    label: "Cursor",
    where: "In Cursor, open Settings → MCP → Add new server, paste this in:",
    code: CONFIG,
  },
  other: {
    label: "Other",
    where: "Add this to your assistant's MCP config (any MCP client works):",
    code: CONFIG,
  },
} as const;

const ASK = "Connect my AevumPay wallet";

/**
 * How to hook an AI assistant up to AevumPay, in three steps. The assistant then gives the user a
 * connect link, which opens the approval screen (/connect?agent=…).
 */
export function AgentSetup() {
  const [client, setClient] = useState<keyof typeof CLIENTS>("claude");
  const c = CLIENTS[client];
  const short = !c.code.includes("\n");
  return (
    <>
      <div className="seg seg-sm" role="group" aria-label="Which assistant">
        {(Object.keys(CLIENTS) as (keyof typeof CLIENTS)[]).map((k) => (
          <button key={k} type="button" aria-pressed={client === k} onClick={() => setClient(k)}>
            {CLIENTS[k].label}
          </button>
        ))}
      </div>

      <ol className="setup-steps">
        <li className="topup-card">
          <span className="topup-step">1</span>
          <div className="topup-body">
            <h2>Add AevumPay to {client === "other" ? "your assistant" : c.label}</h2>
            <p>{c.where}</p>
            {short ? (
              <div className="copyfield">
                <span className="v">{c.code}</span>
                <CopyButton text={c.code} label="Copy command" />
              </div>
            ) : (
              <div className="codecopy">
                <pre className="codebox">{c.code}</pre>
                <CopyButton text={c.code} label="Copy config" className="linkbtn">
                  Copy
                </CopyButton>
              </div>
            )}
          </div>
        </li>
        <li className="topup-card">
          <span className="topup-step">2</span>
          <div className="topup-body">
            <h2>Ask it to connect</h2>
            <p>Send your assistant this message:</p>
            <div className="copyfield">
              <span className="v">{ASK}</span>
              <CopyButton text={ASK} label="Copy message" />
            </div>
          </div>
        </li>
        <li className="topup-card">
          <span className="topup-step">3</span>
          <div className="topup-body">
            <h2>Open the link it sends you</h2>
            <p>You pick a budget, a cap per payment and an end date here. The contract won&apos;t let it spend past them.</p>
          </div>
        </li>
      </ol>

      <p className="hint center">
        More detail for developers on the <Link href="/developers#mcp" className="textlink">developer page</Link>.
      </p>
    </>
  );
}
