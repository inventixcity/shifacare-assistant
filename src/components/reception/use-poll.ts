"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Polls a JSON endpoint every `ms`; returns data, a refetch fn and the set of keys whose JSON changed since last poll. */
export function usePoll<T>(url: string, key: (x: T) => string, ms = 4000, initial?: T[]) {
  const [data, setData] = useState<T[] | null>(initial ?? null);
  const [error, setError] = useState(false);
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const prev = useRef<Map<string, string> | null>(
    initial ? new Map(initial.map((r) => [key(r), JSON.stringify(r)])) : null,
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keyRef = useRef(key);
  keyRef.current = key;

  const load = useCallback(async () => {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const rows = (await res.json()) as T[];
      const next = new Map(rows.map((r) => [keyRef.current(r), JSON.stringify(r)]));
      if (prev.current) {
        const changed = new Set<string>();
        next.forEach((v, k) => {
          if (prev.current!.get(k) !== v) changed.add(k);
        });
        if (changed.size) {
          setFlash(changed);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => setFlash(new Set()), 2200);
        }
      }
      prev.current = next;
      setData(rows);
      setError(false);
    } catch {
      setError(true);
    }
  }, [url]);

  useEffect(() => {
    void load();
    const id = setInterval(load, ms);
    return () => clearInterval(id);
  }, [load, ms]);

  return { data, error, flash, refetch: load };
}
