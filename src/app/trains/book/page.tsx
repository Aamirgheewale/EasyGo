import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingFlow } from "./BookingFlow";

export const metadata: Metadata = { title: "Book your ticket" };

export default function BookPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-6xl animate-pulse px-4 py-8" />}>
      <BookingFlow />
    </Suspense>
  );
}
