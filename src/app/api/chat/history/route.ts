import { asc, eq } from "drizzle-orm";
import { db, chatMessages } from "@/db";
import { requireUser, authErrorResponse } from "@/lib/auth";
import type { Card, ChatMessageDTO } from "@/lib/contracts";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db.select().from(chatMessages).where(eq(chatMessages.userId, user.id)).orderBy(asc(chatMessages.createdAt)).limit(200);
    const out: ChatMessageDTO[] = rows.map((r) => ({ id: r.id, role: r.role, content: r.content, card: (r.card as Card | null) ?? null, createdAt: r.createdAt.toISOString() }));
    return Response.json(out);
  } catch (e) {
    try {
      return authErrorResponse(e);
    } catch {
      return Response.json({ error: "Could not load history" }, { status: 500 });
    }
  }
}
