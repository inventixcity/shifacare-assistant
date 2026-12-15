import "server-only";
import { and, eq } from "drizzle-orm";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
// @ts-ignore - types for qrcode may not be installed
import QRCode from "qrcode";
import { db, appointments, doctors, users } from "@/db";
import { requireUser, authErrorResponse } from "@/lib/auth";
import { passToken } from "@/lib/pass";
import { clinicParts, fmtClinicDate, fmtDayLong, toInstant } from "@/lib/clinic/time";

export const dynamic = "force-dynamic";

const hex = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser(["PATIENT"]);
  } catch (e) {
    return authErrorResponse(e);
  }
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const [row] = await db
    .select({
      id: appointments.id,
      startAt: appointments.startAt,
      status: appointments.status,
      doctorName: doctors.name,
      speciality: doctors.speciality,
      patientName: users.name,
    })
    .from(appointments)
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .innerJoin(users, eq(users.id, appointments.patientId))
    .where(and(eq(appointments.id, id), eq(appointments.patientId, user.id)))
    .limit(1);
  if (!row || row.status !== "BOOKED") return new Response("Not found", { status: 404 });

  const p = clinicParts(row.startAt);
  const end = clinicParts(new Date(row.startAt.getTime() + 30 * 60000));
  const longDate = `${fmtDayLong(p.date)} ${p.date.slice(0, 4)}`;
  const origin = new URL(req.url).origin;
  const qrPng: Buffer = await QRCode.toBuffer(`${origin}/verify/${row.id}?t=${passToken(row.id)}`, {
    margin: 1,
    width: 360,
    color: { dark: "#0F2233", light: "#FFFFFF" },
  });

  const pdf = await PDFDocument.create();
  const W = 419.53, H = 595.28;
  const page = pdf.addPage([W, H]);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ocean = hex("#1D6FB8"), mint = hex("#2FB89B"), ink = hex("#0F2233"), muted = hex("#5F7282");

  const bg = hex("#F4F8F8"), line = hex("#DCE6E8"), white = rgb(1, 1, 1), coral = hex("#F2765A");
  const rr = (x: number, top: number, w: number, h: number, r: number, color: ReturnType<typeof rgb>, border?: ReturnType<typeof rgb>) => {
    const d = `M ${r} 0 H ${w - r} A ${r} ${r} 0 0 1 ${w} ${r} V ${h - r} A ${r} ${r} 0 0 1 ${w - r} ${h} H ${r} A ${r} ${r} 0 0 1 0 ${h - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;
    page.drawSvgPath(d, { x, y: top, color, borderColor: border, borderWidth: border ? 1 : 0 });
  };
  const spaced = (t: string, x: number, y: number, size: number, font: typeof bold, color: ReturnType<typeof rgb>, sp: number, rightAlign = false) => {
    let w = 0;
    for (const c of t) w += font.widthOfTextAtSize(c, size) + sp;
    let cx = rightAlign ? x - w + sp : x;
    for (const c of t) {
      page.drawText(c, { x: cx, y, size, font, color });
      cx += font.widthOfTextAtSize(c, size) + sp;
    }
  };

  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: bg });
  page.drawRectangle({ x: 0, y: H - 120, width: W, height: 120, color: ocean });
  page.drawRectangle({ x: 0, y: H - 124, width: W, height: 4, color: mint });

  // logo mark
  rr(32, H - 40, 40, 40, 10, white);
  rr(34, H - 42, 36, 36, 8, ocean);
  page.drawRectangle({ x: 48, y: H - 70, width: 8, height: 24, color: white });
  page.drawRectangle({ x: 40, y: H - 62, width: 24, height: 8, color: white });
  const pulse = [[38, 58], [46, 58], [49, 66], [53, 50], [56, 60], [66, 60]];
  for (let i = 0; i < pulse.length - 1; i++)
    page.drawLine({ start: { x: pulse[i][0], y: H - pulse[i][1] }, end: { x: pulse[i + 1][0], y: H - pulse[i + 1][1] }, thickness: 1.6, color: mint });

  page.drawText("ShifaCare Family Clinic - Islamabad", { x: 88, y: H - 54, size: 11, font: bold, color: white });
  page.drawText("Appointment pass", { x: 88, y: H - 84, size: 24, font: bold, color: white });
  spaced("CONFIRMED", W - 32, H - 40, 8, bold, coral, 1.6, true);

  // ticket card (absolute y; all blocks verified non-overlapping)
  const cardTop = H - 144, cardBottom = 56, perf = 200;
  rr(32, cardTop, W - 64, cardTop - cardBottom, 16, white, line);
  const label = (t: string, y: number) => spaced(t.toUpperCase(), 56, y, 7.5, bold, muted, 1.2);
  label("Patient", 419);
  page.drawText(row.patientName, { x: 56, y: 392, size: 22, font: bold, color: ink });
  label("Doctor", 360);
  page.drawText(row.doctorName, { x: 56, y: 342, size: 14, font: bold, color: ink });
  page.drawText(row.speciality, { x: 56, y: 326, size: 10, font: reg, color: muted });
  page.drawRectangle({ x: 56, y: 308, width: 48, height: 3, color: mint });
  label("Date", 292);
  page.drawText(longDate, { x: 56, y: 274, size: 15, font: bold, color: ink });
  label("Time", 254);
  page.drawText(`${p.time} - ${end.time}`, { x: 56, y: 226, size: 30, font: bold, color: ocean });

  // perforation (28pt below the time block)
  for (let x = 48; x < W - 48; x += 10) page.drawLine({ start: { x, y: perf }, end: { x: x + 5, y: perf }, thickness: 1, color: hex("#B9C8CC") });
  page.drawCircle({ x: 32, y: perf, size: 11, color: bg, borderColor: line, borderWidth: 1 });
  page.drawCircle({ x: W - 32, y: perf, size: 11, color: bg, borderColor: line, borderWidth: 1 });
  page.drawRectangle({ x: 20, y: perf - 12, width: 12, height: 24, color: bg });
  page.drawRectangle({ x: W - 32, y: perf - 12, width: 12, height: 24, color: bg });

  // stub: y 56..200
  page.drawText("Please arrive 10 minutes early.", { x: 56, y: 166, size: 10.5, font: bold, color: ink });
  page.drawText("12 Jinnah Avenue, Blue Area, Islamabad", { x: 56, y: 152, size: 8.5, font: reg, color: muted });
  label("Booking reference", 126);
  page.drawText(row.id.slice(0, 8).toUpperCase(), { x: 56, y: 104, size: 18, font: bold, color: ink });
  page.drawText(`Issued ${fmtClinicDate()}`, { x: 56, y: 82, size: 8.5, font: reg, color: muted });

  const qr = await pdf.embedPng(qrPng);
  const qx = W - 56 - 96;
  page.drawImage(qr, { x: qx, y: 88, width: 96, height: 96 });
  page.drawText("Scan to verify", { x: qx + (96 - bold.widthOfTextAtSize("Scan to verify", 8)) / 2, y: 76, size: 8, font: bold, color: ink });
  page.drawText("at reception", { x: qx + (96 - reg.widthOfTextAtSize("at reception", 8)) / 2, y: 66, size: 8, font: reg, color: muted });

  // footer (below the card, 32pt bottom margin)
  page.drawText("In an emergency call 1122", { x: 32, y: 32, size: 9, font: bold, color: hex("#D64545") });

  const bytes = await pdf.save();
  const first = row.patientName.split(" ")[0].replace(/[^A-Za-z0-9]/g, "");
  const doc = row.doctorName.replace(/^Dr\.?\s*/i, "").replace(/[^A-Za-z0-9]+/g, "-");
  const filename = `ShifaCare-${first}-${doc}-${p.date}.pdf`;
  void toInstant;
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
