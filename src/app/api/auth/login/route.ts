import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, users } from "@/db";
import { createSession } from "@/lib/auth";
import type { Role } from "@/lib/contracts";

export const dynamic = "force-dynamic";

const HOME: Record<Role, string> = { PATIENT: "/patient", RECEPTION: "/reception", DOCTOR: "/doctor" };

export async function POST(req: Request) {
  let body: { email?: unknown; password?: unknown } = {};
  try {
    body = await req.json();
  } catch {}
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const bad = () => Response.json({ error: "Wrong email or password" }, { status: 401 });
  if (!email || !password) return bad();
  try {
    const [row] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!row || !(await bcrypt.compare(password, row.passwordHash))) return bad();
    const user = { id: row.id, email: row.email, name: row.name, role: row.role, doctorId: row.doctorId };
    await createSession(user);
    return Response.json({ user, redirect: HOME[row.role] });
  } catch {
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
