import { NextResponse } from "next/server";
import { authErrorResponse, requireUser } from "@/lib/auth";
import { getDoctorAppointments } from "@/lib/clinic/engine";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser(["DOCTOR"]);
    if (!user.doctorId) return NextResponse.json([], { status: 200 });
    return NextResponse.json(await getDoctorAppointments(user.doctorId), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return authErrorResponse(e);
  }
}
