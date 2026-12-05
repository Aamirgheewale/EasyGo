import type { Metadata } from "next";

export const metadata: Metadata = { title: "PNR status" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
