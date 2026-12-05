import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBody, PageHero } from "@/components/PageHero";
import { StationBoard } from "@/components/StationBoard";

export const metadata: Metadata = { title: "Station status: live arrivals & departures" };

export default function StationStatusPage() {
  return (
    <>
      <PageHero title="Station Status" subtitle="Live arrivals and departures at any station, with expected times and delays." />
      <PageBody>
        <Suspense fallback={<div className="card h-28 animate-pulse" />}>
          <StationBoard mode="status" />
        </Suspense>
      </PageBody>
    </>
  );
}
