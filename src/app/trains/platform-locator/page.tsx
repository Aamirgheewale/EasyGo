import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBody, PageHero } from "@/components/PageHero";
import { StationBoard } from "@/components/StationBoard";

export const metadata: Metadata = { title: "Platform locator" };

export default function PlatformLocatorPage() {
  return (
    <>
      <PageHero title="Platform Locator" subtitle="Find out which platform your train arrives on before you reach the station." />
      <PageBody>
        <Suspense fallback={<div className="card h-28 animate-pulse" />}>
          <StationBoard mode="platform" />
        </Suspense>
      </PageBody>
    </>
  );
}
