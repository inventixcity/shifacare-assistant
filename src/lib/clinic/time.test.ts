import { describe, expect, it } from "vitest";
import {
  CLINIC_TODAY, addDays, calendarTable, clinicNow, clinicParts, fmtClinicDate, fmtDayLong, fmtFull, fmtShort,
  fmtTime, isoWeekday, toInstant,
} from "./time";

describe("clinic time", () => {
  it("anchors today to Tue 15 Dec 2026 09:00 PKT", () => {
    expect(CLINIC_TODAY).toBe("2026-12-15");
    expect(clinicNow().toISOString()).toBe("2026-12-15T04:00:00.000Z");
    expect(fmtClinicDate()).toBe("Tue 15 Dec 2026");
    expect(isoWeekday("2026-12-15")).toBe(2);
  });

  it("maps relative words from today", () => {
    expect(addDays(CLINIC_TODAY, 1)).toBe("2026-12-16"); // kal
    expect(addDays(CLINIC_TODAY, 2)).toBe("2026-12-17"); // parson
    expect(addDays(CLINIC_TODAY, 3)).toBe("2026-12-18"); // Friday
    expect(isoWeekday("2026-12-18")).toBe(5);
    expect(isoWeekday("2026-12-19")).toBe(6); // Saturday closed
    expect(addDays(CLINIC_TODAY, 6)).toBe("2026-12-21"); // next Monday
    expect(isoWeekday("2026-12-21")).toBe(1);
    expect(addDays(CLINIC_TODAY, 7)).toBe("2026-12-22"); // next Tuesday
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });

  it("converts to and from instants at UTC+5", () => {
    const d = toInstant("2026-12-18", "11:00");
    expect(d.toISOString()).toBe("2026-12-18T06:00:00.000Z");
    expect(clinicParts(d)).toEqual({ date: "2026-12-18", time: "11:00", isoWeekday: 5, minutes: 660 });
    const late = toInstant("2026-12-18", "23:30");
    expect(clinicParts(late).date).toBe("2026-12-18");
  });

  it("formats", () => {
    const d = toInstant("2026-12-18", "11:00");
    expect(fmtFull(d)).toBe("Friday 18 December 2026 at 11:00");
    expect(fmtShort(d)).toBe("Fri 18 Dec, 11:00");
    expect(fmtTime(d)).toBe("11:00");
    expect(fmtDayLong("2026-12-19")).toBe("Saturday 19 December");
  });

  it("builds a calendar table", () => {
    const t = calendarTable(21);
    expect(t).toHaveLength(21);
    expect(t[0]).toEqual({ date: "2026-12-15", weekday: "Tuesday", label: "Tuesday 15 December" });
    expect(t[4].weekday).toBe("Saturday");
  });
});
