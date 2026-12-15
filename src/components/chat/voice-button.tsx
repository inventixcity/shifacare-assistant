"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

type Rec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function VoiceButton({ onText }: { onText: (t: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState<"en-US" | "ur-PK">("en-US");
  const rec = useRef<Rec | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);
  if (!supported) return null;

  const toggle = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const w = window as unknown as Record<string, new () => Rec>;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (e) => {
      const t = Array.from(e.results).map((x) => x[0].transcript).join(" ");
      if (t) onText(t);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => setLang((l) => (l === "en-US" ? "ur-PK" : "en-US"))}
        className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-ink-soft hover:bg-surface-2"
        aria-label="Toggle voice language"
      >
        {lang === "en-US" ? "EN" : "UR"}
      </button>
      <button
        type="button"
        onClick={toggle}
        aria-label={listening ? "Stop listening" : "Speak"}
        className={`relative grid size-10 place-items-center rounded-full border border-line transition ${
          listening ? "bg-danger text-white" : "bg-surface text-ink-soft hover:bg-surface-2"
        }`}
      >
        {listening && <span className="absolute inset-0 animate-pulse rounded-full bg-danger/40" />}
        {listening ? <MicOff className="relative size-4" /> : <Mic className="relative size-4" />}
      </button>
    </div>
  );
}
