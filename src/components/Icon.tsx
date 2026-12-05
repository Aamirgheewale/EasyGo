const PATHS: Record<string, string> = {
  train: "M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm-3 8h16M8 15h.01M16 15h.01M8 21l2-3m6 3-2-3",
  ticket: "M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4V8Zm11-2v12",
  live: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  search: "m21 21-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z",
  seat: "M6 4v9a2 2 0 0 0 2 2h8m-10 0-1 6m11-6 1 6M9 4v7h8",
  clock: "M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  station: "M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6",
  platform: "M4 17h16M4 21h16M8 3v14m8-14v14M8 7h8",
  coach: "M3 7h18v9H3zM3 12h18M7 16v2m10-2v2M7 7v5m5-5v5m5-5v5",
  calendar: "M7 3v4m10-4v4M4 9h16M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  swap: "M7 7h13l-4-4M17 17H4l4 4",
  user: "M20 21a8 8 0 1 0-16 0m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  chevron: "m9 6 6 6-6 6",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7l1-8Z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Zm-3 9 2 2 4-4",
  refund: "M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5",
  headset: "M4 15v-3a8 8 0 1 1 16 0v3m-16 0a2 2 0 0 0 2 2h1v-5H6a2 2 0 0 0-2 2Zm16 0a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2Zm-3 2v1a3 3 0 0 1-3 3h-2",
  rupee: "M6 4h12M6 9h12M14 20 7 13h2a4 4 0 0 0 4-4V4",
  check: "m5 12 5 5 9-10",
  x: "M6 6l12 12M18 6 6 18",
  info: "M12 16v-4m0-4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  food: "M7 3v8a2 2 0 0 0 2 2v8M5 3v5a2 2 0 0 0 2 2m4-7v5a2 2 0 0 1-2 2m8-7c-1.7 0-3 2-3 5s1.3 4 3 4v8",
  filter: "M4 5h16l-6 8v5l-4 2v-7L4 5Z",
  sparkle: "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3Zm7 11 .9 2.1 2.1.9-2.1.9L19 20l-.9-2.1-2.1-.9 2.1-.9L19 14Z",
  send: "M4 12 20 4l-6 16-3-7-7-1Z",
};

export function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof PATHS | string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={PATHS[name] ?? PATHS.info} />
    </svg>
  );
}
