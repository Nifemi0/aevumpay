import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Scan a QR code",
  description: "Scan an AevumPay QR code to pay someone, pay a request or open a shop.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
