import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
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

const digits = () => String(Math.floor(1000 + Math.random() * 9000));

export async function POST(req: Request) {
  try {
    await requireUser(["RECEPTION"]);
    const b = (await req.json().catch(() => null)) as { name?: string; phone?: string; email?: string } | null;
    const name = b?.name?.trim().replace(/\s+/g, " ");
    if (!name || name.length < 2) return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "patient";
    const first = slug.split("-")[0] || "patient";
    const email = (b?.email?.trim() || `${first}.${digits()}@patients.shifacare.example`).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "That email address looks invalid." }, { status: 400 });
    const [dup] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (dup) return NextResponse.json({ error: "A patient with that email already exists." }, { status: 409 });
    const id = `${slug}-${digits()}`;
    await db.insert(users).values({
      id,
      email,
      name,
      role: "PATIENT",
      passwordHash: await bcrypt.hash("Demo123!", 10),
      note: b?.phone?.trim() || null,
    });
    return NextResponse.json({ id, name, email }, { status: 201 });
  } catch (e) {
    return authErrorResponse(e);
  }
}
