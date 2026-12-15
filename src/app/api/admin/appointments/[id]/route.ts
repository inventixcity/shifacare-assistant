import { NextResponse } from "next/server";
import { authErrorResponse, requireUser } from "@/lib/auth";
import { cancelAppointment, getAllAppointments, nearestFreeSlots, rescheduleAppointment, checkSlot } from "@/lib/clinic/engine";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser(["RECEPTION"]);
    const { id } = await ctx.params;
    const body = (await req.json().catch(() => null)) as { date?: string; time?: string } | null;
    if (!body?.date || !body?.time) return NextResponse.json({ error: "Date and time are required." }, { status: 400 });
    const appt = (await getAllAppointments()).find((a) => a.id === id);
    if (!appt) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    const chk = await checkSlot({ doctorId: appt.doctorId, date: body.date, time: body.time, ignoreAppointmentId: id });
    if (!chk.ok) return fail(chk.code, chk.message, appt.doctorId, new Date(`${body.date}T${body.time}:00+05:00`), id);
    const res = await rescheduleAppointment({
      appointmentId: id,
      patientId: appt.patientId,
      newStart: chk.startAt,
      by: { userId: user.id, role: user.role },
    });
    if (!res.ok) return fail(res.code, res.message, appt.doctorId, chk.startAt, id);
    return NextResponse.json(res.appointment);
  } catch (e) {
    return authErrorResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    const user = await requireUser(["RECEPTION"]);
    const { id } = await ctx.params;
    const appt = (await getAllAppointments()).find((a) => a.id === id);
    if (!appt) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    const res = await cancelAppointment({ appointmentId: id, patientId: appt.patientId, by: { userId: user.id, role: user.role } });
    if (!res.ok) return NextResponse.json({ error: res.message }, { status: 400 });
    return NextResponse.json(res.appointment);
  } catch (e) {
    return authErrorResponse(e);
  }
}

async function fail(code: string, message: string, doctorId: string, around: Date, ignore?: string) {
  if (code === "TAKEN") {
    const options = await nearestFreeSlots({ doctorId, around, count: 3, ignoreAppointmentId: ignore }).catch(() => []);
    return NextResponse.json({ error: "That slot is already booked.", options }, { status: 409 });
  }
  return NextResponse.json({ error: message }, { status: code === "NOT_FOUND" ? 404 : 400 });
}
