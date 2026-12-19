import { expect, it } from "vitest";
import { arabicDay } from "@/lib/dates";

it("writes the day in Egypt's time zone", () => {
  expect(arabicDay(Date.parse("2026-12-19T10:00:00Z"))).toBe("19 ديسمبر");
  expect(arabicDay(Date.parse("2026-12-19T22:30:00Z"))).toBe("20 ديسمبر");
});
