import { NextResponse } from "next/server";
import { authErrorResponse, requireUser } from "@/lib/auth";
import { getAllAppointments } from "@/lib/clinic/engine";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireUser(["RECEPTION"]);
    const sp = new URL(req.url).searchParams;
    const status = sp.get("status");
    const items = await getAllAppointments({
      doctorId: sp.get("doctorId") || undefined,
      date: sp.get("date") || undefined,
      status: status === "BOOKED" || status === "CANCELLED" ? status : undefined,
    });
    return NextResponse.json(items, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return authErrorResponse(e);
  }
}
