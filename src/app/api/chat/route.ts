import { requireUser, authErrorResponse } from "@/lib/auth";
import { runAssistant } from "@/lib/assistant/planner";
import type { ChatEvent, Lang } from "@/lib/contracts";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  let user;
  try {
    user = await requireUser(["PATIENT"]);
  } catch (e) {
    return authErrorResponse(e);
  }
  let body: { message?: unknown; lang?: unknown } = {};
  try {
    body = await req.json();
  } catch {}
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 1000) : "";
  if (!message) return Response.json({ error: "Message is required" }, { status: 400 });
  const lang: Lang | undefined = body.lang === "en" || body.lang === "roman_urdu" ? body.lang : undefined;

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const emit = (e: ChatEvent) => {
        if (closed) return;
        try {
          controller.enqueue(enc.encode(JSON.stringify(e) + "\n"));
        } catch {
          closed = true;
        }
      };
      try {
        await runAssistant(user, message, emit, lang);
      } catch (err) {
        console.error("[chat]", err);
        emit({ type: "error", text: "The assistant is unavailable right now. Please try again." });
        emit({ type: "done", appointmentsChanged: false });
      } finally {
        if (!closed) {
          try {
            controller.close();
          } catch {}
        }
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
}
