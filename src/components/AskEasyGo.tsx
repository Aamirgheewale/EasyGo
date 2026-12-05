"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { STARTERS, reply, type ChatContext, type Reply, type TrainCard } from "@/lib/ai/assistant";
import { nowMin, todayISO } from "@/lib/dates";
import { Icon } from "./Icon";

type Msg = { id: number; role: "user" | "bot"; text?: string; reply?: Reply };

/** Open the assistant from anywhere, optionally asking a question right away. */
export function askEasyGo(question?: string) {
  window.dispatchEvent(new CustomEvent("easygo:ask", { detail: question ?? "" }));
}

function rich(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).map((part, i) =>
    part.startsWith("**") ? (
      <b key={i}>{part.slice(2, -2)}</b>
    ) : part.startsWith("_") && part.endsWith("_") && part.length > 2 ? (
      <i key={i} className="text-slate-500">
        {part.slice(1, -1)}
      </i>
    ) : (
      part
    ),
  );
}

export function AskEasyGo() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [ctx, setCtx] = useState<ChatContext>({});
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const idRef = useRef(1);
  const ctxRef = useRef<ChatContext>({});

  function send(text: string) {
    const q = text.trim();
    if (!q || typing) return;
    setMsgs((m) => [...m, { id: idRef.current++, role: "user", text: q }]);
    setInput("");
    setTyping(true);
    setTimeout(
      () => {
        const r = reply(q, ctxRef.current, todayISO(), nowMin());
        ctxRef.current = r.context;
        setCtx(r.context);
        setMsgs((m) => [...m, { id: idRef.current++, role: "bot", reply: r }]);
        setTyping(false);
      },
      450 + Math.min(900, q.length * 12),
    );
  }

  // open (and optionally ask) from anywhere in the app
  useEffect(() => {
    const onAsk = (e: Event) => {
      const q = (e as CustomEvent<string>).detail;
      setOpen(true);
      if (q) send(q);
      else setTimeout(() => inputRef.current?.focus(), 50);
    };
    window.addEventListener("easygo:ask", onAsk);
    return () => window.removeEventListener("easygo:ask", onAsk);
  });

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, open]);

  const lastBot = [...msgs].reverse().find((m) => m.role === "bot");
  const suggestions = lastBot?.reply?.suggestions ?? (msgs.length ? [] : STARTERS);

  return (
    <>
      {!open && (
        <button
          onClick={() => {
            setOpen(true);
            setTimeout(() => inputRef.current?.focus(), 50);
          }}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-gradient-to-br from-brand-600 to-ink px-4 py-3 text-sm font-semibold text-white shadow-xl ring-4 ring-white/70 transition hover:scale-105"
          aria-label="Ask EasyGo assistant"
        >
          <Icon name="sparkle" className="h-5 w-5 text-sun" />
          <span className="hidden sm:inline">Ask EasyGo</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-x-2 bottom-2 z-50 flex h-[min(640px,calc(100dvh-1rem))] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[420px]">
          <div className="flex items-center gap-3 bg-gradient-to-r from-ink to-brand-700 px-4 py-3 text-white">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
              <Icon name="sparkle" className="h-5 w-5 text-sun" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold leading-5">Ask EasyGo</p>
              <p className="text-[11px] text-brand-100">Simulated AI · runs in your browser · English &amp; Hinglish</p>
            </div>
            <div className="ml-auto flex gap-1">
              {msgs.length > 0 && (
                <button
                  className="rounded-lg px-2 py-1 text-xs text-brand-100 hover:bg-white/10"
                  onClick={() => {
                    setMsgs([]);
                    setCtx({});
                    ctxRef.current = {};
                  }}
                >
                  New chat
                </button>
              )}
              <button className="rounded-lg p-1.5 hover:bg-white/10" onClick={() => setOpen(false)} aria-label="Close assistant">
                <Icon name="x" className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
            {msgs.length === 0 && (
              <div className="rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200">
                <p className="font-semibold">Namaste! 👋 How can I help?</p>
                <p className="mt-1 text-slate-600">
                  Ask the way you&apos;d ask a friend, e.g. <i>&ldquo;kal raat Delhi se Mumbai, AC, 3000 ke andar&rdquo;</i>. I can find trains, explain SL/3A/2A, plan Tatkal, check a PNR or tell you where a train is.
                </p>
              </div>
            )}
            {msgs.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2 text-sm text-white">{m.text}</p>
                </div>
              ) : (
                <BotMessage key={m.id} r={m.reply!} onNavigate={() => setOpen(false)} />
              ),
            )}
            {typing && (
              <div className="flex w-16 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-white px-3 py-3 ring-1 ring-slate-200">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${i * 120}ms` }} />
                ))}
              </div>
            )}
          </div>

          {suggestions.length > 0 && !typing && (
            <div className="flex gap-2 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2 [scrollbar-width:none]">
              {suggestions.map((s) => (
                <button key={s} onClick={() => send(s)} className="chip shrink-0 bg-brand-50 text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100">
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              ref={inputRef}
              className="field flex-1"
              placeholder={ctx.awaiting ? `Type the ${ctx.awaiting === "from" ? "starting" : "destination"} city…` : "Ask about trains, classes, Tatkal, PNR…"}
              value={input}
              maxLength={200}
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="btn-primary h-10 w-10 p-0" disabled={!input.trim() || typing} aria-label="Send">
              <Icon name="send" className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

function BotMessage({ r, onNavigate }: { r: Reply; onNavigate: () => void }) {
  return (
    <div className="max-w-[95%] space-y-2">
      <div className="rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-sm leading-6 ring-1 ring-slate-200">
        <p>{rich(r.text)}</p>
        {r.bullets && r.bullets.length > 0 && (
          <ul className="mt-1.5 space-y-1 text-[13px] text-slate-700">
            {r.bullets.map((b) => (
              <li key={b} className="flex gap-1.5">
                <span className="text-brand-600">•</span>
                <span>{rich(b)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {r.cards?.map((c) => <MiniCard key={c.number + c.cls} c={c} onNavigate={onNavigate} />)}
      {r.actions && r.actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {r.actions.map((a) => (
            <Link key={a.href} href={a.href} onClick={onNavigate} className="btn-ghost bg-white px-3 py-1.5 text-xs">
              {a.label} →
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function MiniCard({ c, onNavigate }: { c: TrainCard; onNavigate: () => void }) {
  const tone = c.availKind === "AVL" ? "text-emerald-600" : c.availKind === "RAC" ? "text-amber-600" : c.availKind === "TQ" ? "text-slate-600" : "text-orange-600";
  return (
    <div className="rounded-2xl bg-white p-3 text-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap gap-1">
        {c.badges.map((b) => (
          <span key={b.label} className={`chip px-2 py-0.5 text-[10px] ${b.tone}`}>
            {b.label}
          </span>
        ))}
      </div>
      <p className="mt-1 font-semibold leading-5">
        <span className="text-brand-700">{c.number}</span> {c.name}
      </p>
      <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
        <span>
          <b className="text-ink">{c.dep}</b> {c.from} → <b className="text-ink">{c.arr}</b> {c.to} · {c.duration}
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
        <span className="font-mono text-xs font-bold">{c.cls}</span>
        <span className={`text-xs font-bold ${tone}`}>{c.avail}</span>
        <span className="text-xs font-bold">{c.fare}</span>
        <Link href={c.href} onClick={onNavigate} className="btn-primary px-3 py-1 text-xs">
          Book
        </Link>
      </div>
      {c.tatkal && (
        <p className="mt-1.5 text-[11px] text-slate-600">
          Tatkal odds: <b className="text-emerald-700">{c.tatkal.withKit}%</b> with a saved kit · {c.tatkal.manual}% manual · {c.tatkal.demand} demand
        </p>
      )}
      {!c.tatkal && c.chance < 100 && <p className="mt-1.5 text-[11px] text-slate-600">{c.chance}% chance of confirmation</p>}
      <p className="mt-1 text-[11px] text-slate-500">{c.why}</p>
    </div>
  );
}
