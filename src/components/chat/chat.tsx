"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, RotateCw, Send, Info } from "lucide-react";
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

export function Chat({ firstName, onAppointmentsChanged }: { firstName: string; onAppointmentsChanged: () => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [steps, setSteps] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ level: "info" | "warn"; text: string } | null>(null);
  const [input, setInput] = useState("");
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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
      setSteps([]);
      setNotice(null);
      setItems((p) => [
        ...p.filter((x) => x.kind !== "error"),
        { kind: "msg", m: { id: "tmp-" + Date.now(), role: "user", content: t, card: null, createdAt: new Date().toISOString() } },
      ]);
      let failed = false;
      try {
        await streamChat(t, undefined, (e) => {
          if (e.type === "status") setSteps((s) => [...s, e.text]);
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
    <section className="flex h-[calc(100dvh-170px)] min-h-[460px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_8px_30px_rgba(15,34,51,0.06)] lg:h-[calc(100dvh-110px)]">
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-amber/20"
          >
            <div className="flex items-center gap-2 px-4 py-2 text-xs text-ink">
              <Info className="size-3.5 shrink-0" /> {notice.text}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-5">
        {loaded && items.length === 0 && !busy && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="py-10 text-center">
            <div className="text-lg font-semibold text-ink">Assalam o Alaikum, {firstName}</div>
            <p className="mt-1 text-sm text-ink-muted">Book, move or cancel an appointment in plain English or Roman Urdu.</p>
          </motion.div>
        )}
        {items.map((it) =>
          it.kind === "error" ? (
            <motion.div key={it.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex">
              <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-ink">
                <div className="flex items-center gap-2 font-medium text-danger">
                  <AlertTriangle className="size-4" /> {it.text}
                </div>
                <button
                  onClick={() => send(it.retry)}
                  disabled={busy}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:bg-surface-2"
                >
                  <RotateCw className="size-3" /> Retry
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={it.m.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className={`flex flex-col ${it.m.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[80%] ${
                  it.m.role === "user"
                    ? "rounded-br-md bg-primary text-white"
                    : "rounded-bl-md bg-surface-2 text-ink"
                }`}
              >
                {it.m.content}
              </div>
              {it.m.card && (
                <div className="w-full max-w-[92%] sm:max-w-[80%]">
                  <MessageCard
                    card={it.m.card}
                    isLatest={it.m.id === lastMsgId && !busy}
                    onSend={send}
                    onResolved={(m, changed) => {
                      setItems((p) => [...p, { kind: "msg", m }]);
                      if (changed) onAppointmentsChanged();
                    }}
                  />
                </div>
              )}
            </motion.div>
          ),
        )}
        <AnimatePresence>{busy && <StatusLine key="status" steps={steps} />}</AnimatePresence>
        <div ref={endRef} />
      </div>

      <div className="border-t border-line bg-bg/60 p-3">
        <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              disabled={busy}
              onClick={() => send(s)}
              className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-ink-soft transition hover:border-primary/40 hover:text-primary disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your request, e.g. kal 4 baje appointment chahiye"
            className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <VoiceButton onText={(t) => setInput((v) => (v ? v + " " : "") + t)} />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send"
            className="grid size-10 place-items-center rounded-xl bg-primary text-white transition hover:bg-primary-deep disabled:opacity-40"
          >
            <Send className="size-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
