import { requireUser, authErrorResponse } from "@/lib/auth";
import { resetDemoData } from "@/lib/seed";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST() {
  try {
    await requireUser(["RECEPTION"]);
  } catch (e) {
    return authErrorResponse(e);
  }
  try {
    await resetDemoData();
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Reset failed. Please try again." }, { status: 500 });
  }
}
