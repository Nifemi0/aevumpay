import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Money that arrived, requests that were paid, and payment alerts for this device.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
