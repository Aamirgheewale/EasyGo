import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBody, PageHero } from "@/components/PageHero";
import { ClassGuideView } from "./ClassGuideView";

export const metadata: Metadata = { title: "Train class guide: SL, 3A, 2A, 1A, CC explained" };

export default function ClassGuidePage() {
  return (
    <>
      <PageHero
        title="Which class should I book?"
        subtitle="SL, 3A, 2A, CC… explained in plain words, with coach layouts and a 30-second quiz that recommends the right class for your trip."
      />
      <PageBody>
        <Suspense fallback={<div className="card h-64 animate-pulse" />}>
          <ClassGuideView />
        </Suspense>
      </PageBody>
    </>
  );
}
