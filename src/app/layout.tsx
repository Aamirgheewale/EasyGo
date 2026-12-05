import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AskEasyGo } from "@/components/AskEasyGo";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "EasyGo · Train search, PNR status & live running status",
    template: "%s · EasyGo",
  },
  description:
    "EasyGo helps you search trains, check seat availability, follow live running status, check PNR status and book (demo) train tickets.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <AskEasyGo />
      </body>
    </html>
  );
}
