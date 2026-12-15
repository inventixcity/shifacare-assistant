"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, RotateCw, Send, Info, Sparkles } from "lucide-react";
import type { ChatMessageDTO } from "@/lib/contracts";
import { streamChat } from "./ndjson";
import { StatusLine } from "./status-line";
import { MessageCard } from "./cards";
import { VoiceButton } from "./voice-button";

type Item =
  | { kind: "msg"; m: ChatMessageDTO }
  | { kind: "error"; id: string; text: string; retry: string };

const SUGGESTIONS = [
  "Move my appointment to Friday, same time",
  "parson busy hoon, Friday kar do",
  "Book a dentist for Monday at 4",
  "Meri appointments dikhao",
  "Cancel my appointment",
];

export function Chat({
  firstName,
  onAppointmentsChanged,
  initialHistory,
}: {
  firstName: string;
  onAppointmentsChanged: () => void;
  initialHistory?: ChatMessageDTO[];
}) {
  const [items, setItems] = useState<Item[]>(() => (initialHistory ?? []).map((m) => ({ kind: "msg", m })));
  const [steps, setSteps] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ level: "info" | "warn"; text: string } | null>(null);
  const [input, setInput] = useState("");
  const [loaded, setLoaded] = useState(Boolean(initialHistory));
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialHistory) return;
    fetch("/api/chat/history")
      .then((r) => (r.ok ? r.json() : []))
      .then((h: ChatMessageDTO[]) => setItems(h.map((m) => ({ kind: "msg", m }))))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [items, steps, busy]);

  const send = useCallback(
    async (text: string) => {
      const t = text.trim();
      if (!t || busy) return;
      setInput("");
      setBusy(true);
      setSteps(["Understanding your request..."]);
      setNotice(null);
      setItems((p) => [
        ...p.filter((x) => x.kind !== "error"),
        { kind: "msg", m: { id: "tmp-" + Date.now(), role: "user", content: t, card: null, createdAt: new Date().toISOString() } },
      ]);
      let failed = false;
      try {
        await streamChat(t, undefined, (e) => {
          if (e.type === "status") setSteps((s) => (s[s.length - 1] === e.text ? s : [...s, e.text]));
          else if (e.type === "notice") setNotice({ level: e.level, text: e.text });
          else if (e.type === "message") setItems((p) => [...p, { kind: "msg", m: e.message }]);
          else if (e.type === "error") {
            failed = true;
            setItems((p) => [...p, { kind: "error", id: "e" + Date.now(), text: e.text, retry: t }]);
          } else if (e.type === "done" && e.appointmentsChanged) onAppointmentsChanged();
        });
      } catch {
        if (!failed)
          setItems((p) => [
            ...p,
            { kind: "error", id: "e" + Date.now(), text: "I could not reach the assistant. Please try again.", retry: t },
          ]);
      } finally {
        setBusy(false);
        setSteps([]);
      }
    },
    [busy, onAppointmentsChanged],
  );

  const lastMsgId = [...items].reverse().find((x) => x.kind === "msg")?.kind === "msg"
    ? (([...items].reverse().find((x) => x.kind === "msg") as { m: ChatMessageDTO }).m.id)
    : "";


  // Lets other panels (e.g. the live schedule) send a request into the chat.
  useEffect(() => {
    const onPrompt = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (typeof text === "string") void send(text);
    };
    window.addEventListener("sc:prompt", onPrompt);
    return () => window.removeEventListener("sc:prompt", onPrompt);
  }, [send]);

  return (
    <section className="relative flex h-[calc(100dvh-170px)] min-h-[480px] flex-col overflow-hidden rounded-[28px] border border-line bg-surface shadow-[0_8px_30px_rgba(15,34,51,0.06)] lg:h-[calc(100dvh-110px)]">
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mx-4 mt-3 flex items-center gap-2 rounded-full bg-amber/20 px-4 py-2 text-xs text-ink"
          >
            <Info className="size-3.5 shrink-0" /> {notice.text}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 space-y-4 overflow-y-auto px-3 py-5 sm:px-6">
        {loaded && items.length === 0 && !busy && (
          <div className="flex flex-col items-center px-2 py-10 text-center">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mb-4 grid size-14 place-items-center rounded-full bg-primary text-white shadow-[0_8px_30px_rgba(29,111,184,0.35)]"
            >
              <Sparkles className="size-6" />
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="text-2xl font-bold text-ink sm:text-3xl"
            >
              Assalam o Alaikum, <span className="text-coral">{firstName}</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 max-w-md text-sm text-ink-muted"
            >
              Book, move or cancel an appointment in plain English or Roman Urdu. Try one of these.
            </motion.p>
            <div className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s, i) => (
                <motion.button
                  key={s}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                  
                  onClick={() => send(s)}
                  className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink-soft transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-white"
                >
                  {s}
                </motion.button>
              ))}
            </div>
          </div>
        )}
        {items.map((it) =>
          it.kind === "error" ? (
            <motion.div key={it.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5">
              <Avatar />
              <div className="max-w-[85%] rounded-[24px] rounded-tl-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-ink">
                <div className="flex items-center gap-2 font-medium text-danger">
                  <AlertTriangle className="size-4" /> {it.text}
                </div>
                <button
                  onClick={() => send(it.retry)}
                  disabled={busy}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-ink hover:text-white"
                >
                  <RotateCw className="size-3" /> Retry
                </button>
              </div>
            </motion.div>
          ) : it.m.role === "user" ? (
            <motion.div
              key={it.m.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex justify-end"
            >
              <div className="max-w-[85%] whitespace-pre-wrap rounded-[24px] rounded-br-md bg-primary px-4 py-2.5 text-sm leading-relaxed text-white shadow-[0_4px_14px_rgba(29,111,184,0.25)] sm:max-w-[75%]">
                {it.m.content}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={it.m.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex gap-2.5"
            >
              <Avatar />
              <div className="min-w-0 max-w-[88%] sm:max-w-[78%]">
                <div className="whitespace-pre-wrap rounded-[24px] rounded-tl-md border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-ink shadow-[0_4px_20px_rgba(15,34,51,0.05)]">
                  {it.m.content}
                </div>
                {it.m.card && (
                  <MessageCard
                    card={it.m.card}
                    isLatest={it.m.id === lastMsgId && !busy}
                    onSend={send}
                    onResolved={(m, changed) => {
                      setItems((p) => [...p, { kind: "msg", m }]);
                      if (changed) onAppointmentsChanged();
                    }}
                  />
                )}
              </div>
            </motion.div>
          ),
        )}
        <AnimatePresence>
          {busy && (
            <div className="flex gap-2.5">
              <Avatar />
              <StatusLine key="status" steps={steps} />
            </div>
          )}
        </AnimatePresence>
        <div ref={endRef} />
      </div>

      <div className="p-3 sm:px-5 sm:pb-4">
        {items.length > 0 && (
          <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                disabled={busy}
                onClick={() => send(s)}
                className="shrink-0 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs text-ink-soft transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-white disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <form
          className="flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-5 shadow-[0_8px_30px_rgba(15,34,51,0.10)] transition focus-within:border-[#1D6FB8]/40 focus-within:ring-2 focus-within:ring-[#1D6FB8]/25"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your request, e.g. kal 4 baje appointment chahiye"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none focus:outline-none focus-visible:outline-none ring-0 placeholder:text-ink-muted"
          />
          <VoiceButton onText={(t) => setInput((v) => (v ? v + " " : "") + t)} />
          <motion.button
            
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send"
            className="grid size-11 place-items-center rounded-full bg-coral text-white transition-colors hover:bg-coral-deep disabled:opacity-40"
          >
            <Send className="size-4" />
          </motion.button>
        </form>
      </div>
    </section>
  );
}

function Avatar() {
  return (
    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-mint text-white shadow-sm">
      <Sparkles className="size-4" />
    </span>
  );
}
