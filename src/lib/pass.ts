import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export function passToken(appointmentId: string): string {
  return createHmac("sha256", process.env.AUTH_SECRET ?? "dev-secret")
    .update(appointmentId)
    .digest("base64url")
    .slice(0, 16);
}

export function verifyPass(id: string, token: string | undefined | null): boolean {
  if (!token) return false;
  const a = Buffer.from(passToken(id));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}
