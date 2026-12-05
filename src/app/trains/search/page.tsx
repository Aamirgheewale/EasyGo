import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults } from "./SearchResults";

export const metadata: Metadata = { title: "Train search results" };

export default function SearchPage() {
  return (
    <Suspense fallback={<ResultsSkeleton />}>
      <SearchResults />
    </Suspense>
  );
}

function ResultsSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      <div className="h-24 animate-pulse rounded-2xl bg-white" />
      <div className="h-14 animate-pulse rounded-2xl bg-white" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-2xl bg-white" />
      ))}
    </div>
  );
}
