"use client";
import { useState } from "react";
import { Check, Download, Loader2 } from "lucide-react";

export function PassButton({ id, className = "" }: { id: string; className?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "stale">("idle");
  const go = async () => {
    if (state === "busy") return;
    setState("busy");
    try {
      const r = await fetch(`/api/me/appointments/${id}/pass`);
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      const cd = r.headers.get("content-disposition") ?? "";
      const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
      const name = m ? decodeURIComponent(m[1]) : "ShifaCare-appointment-pass.pdf";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setState("done");
      setTimeout(() => setState("idle"), 4000);
    } catch {
      setState("stale");
      window.dispatchEvent(new Event("sc:appointments-refresh"));
      setTimeout(() => setState("idle"), 4000);
    }
  };
  if (state === "stale")
    return <span className={`text-xs text-ink-soft ${className}`}>This appointment changed. Refreshing your appointments…</span>;
  if (state === "done")
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold text-mint-deep ${className}`}>
        <Check className="size-3.5" /> Pass downloaded
      </span>
    );
  return (
    <button
      type="button"
      onClick={go}
      className={`inline-flex items-center gap-1.5 text-xs font-semibold text-primary underline-offset-4 transition-colors hover:text-coral-deep hover:underline ${className}`}
    >
      {state === "busy" ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />} Download pass (PDF)
    </button>
  );
}
