import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { authErrorResponse, requireUser } from "@/lib/auth";
import { db, users } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireUser(["RECEPTION"]);
    const rows = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(eq(users.role, "PATIENT"));
    return NextResponse.json(rows.sort((a, b) => a.name.localeCompare(b.name)), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return authErrorResponse(e);
  }
}
