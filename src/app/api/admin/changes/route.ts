import { NextResponse } from "next/server";
import { authErrorResponse, requireUser } from "@/lib/auth";
import { getChangeLog } from "@/lib/clinic/engine";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireUser(["RECEPTION"]);
    return NextResponse.json(await getChangeLog(50), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return authErrorResponse(e);
  }
}
