import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const HOME: Record<string, string> = { PATIENT: "/patient", RECEPTION: "/reception", DOCTOR: "/doctor" };
const PREFIX: Record<string, string> = { "/patient": "PATIENT", "/reception": "RECEPTION", "/doctor": "DOCTOR" };

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const base = "/" + pathname.split("/")[1];
  const needed = PREFIX[base];
  if (!needed) return NextResponse.next();

  let role: string | null = null;
  const token = request.cookies.get("sc_session")?.value;
  if (token) {
    try {
      const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "dev-only-secret-change-me-please-32chars");
      const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
      role = String(payload.role);
    } catch {}
  }
  if (!role) return NextResponse.redirect(new URL("/login", request.url));
  if (role !== needed) return NextResponse.redirect(new URL(HOME[role] ?? "/login", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/patient/:path*", "/reception/:path*", "/doctor/:path*"] };
