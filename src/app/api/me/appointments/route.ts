import { requireUser, authErrorResponse } from "@/lib/auth";
import { getPatientAppointments } from "@/lib/clinic/engine";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    const user = await requireUser();
    return Response.json(await getPatientAppointments(user.id));
  } catch (e) {
    try {
      return authErrorResponse(e);
    } catch {
      return Response.json({ error: "Could not load appointments" }, { status: 500 });
    }
  }
}
