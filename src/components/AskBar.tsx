"use client";

import { useState } from "react";
import { askEasyGo } from "./AskEasyGo";
import { Icon } from "./Icon";

const EXAMPLES = ["kal raat Delhi se Mumbai AC", "SL vs 3A?", "Tatkal Mumbai to Pune", "Where is 12327?"];

/** A natural-language search box that hands the question to the assistant. */
export function AskBar() {
  const [q, setQ] = useState("");
  return (
    <div className="mt-4 rounded-2xl bg-gradient-to-r from-ink to-brand-800 p-4 text-white shadow-lg">
      <form
        className="flex items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          askEasyGo(q);
          setQ("");
        }}
      >
        <Icon name="sparkle" className="h-6 w-6 shrink-0 text-sun" />
        <input
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-300"
          placeholder="Or just ask: “cheapest AC train to Goa this Friday night”"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="btn-sun shrink-0 px-4 py-2">Ask EasyGo</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2 pl-9">
        {EXAMPLES.map((x) => (
          <button key={x} type="button" onClick={() => askEasyGo(x)} className="chip bg-white/10 text-slate-100 ring-1 ring-white/20 hover:bg-white/20">
            {x}
          </button>
        ))}
        <span className="chip text-slate-400">Simulated AI · English &amp; Hinglish</span>
      </div>
    </div>
  );
}
