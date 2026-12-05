import type { Metadata } from "next";

export const metadata: Metadata = { title: "Your ticket" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
