import { describe, expect, it } from "vitest";
import { arabicCount } from "@/lib/arabic-count";

describe("Arabic counted nouns", () => {
  it("uses the right form for each number", () => {
    expect([1, 2, 3, 10, 11, 40, 99, 100, 103].map((n) => arabicCount(n, "exam"))).toEqual([
      "امتحان واحد", "امتحانان", "3 امتحانات", "10 امتحانات", "11 امتحانًا", "40 امتحانًا", "99 امتحانًا", "100 امتحان", "103 امتحانات",
    ]);
    expect(arabicCount(40, "question")).toBe("40 سؤالًا");
    expect(arabicCount(60, "minute")).toBe("60 دقيقة");
    expect([1, 2, 5, 12].map((n) => arabicCount(n, "student"))).toEqual(["طالب واحد", "طالبان", "5 طلاب", "12 طالبًا"]);
    expect([2, 3, 11].map((n) => arabicCount(n, "chapter"))).toEqual(["فصلان", "3 فصول", "11 فصلًا"]);
    expect([1, 4].map((n) => arabicCount(n, "lesson"))).toEqual(["درس واحد", "4 دروس"]);
    expect([1, 2, 3].map((n) => arabicCount(n, "time"))).toEqual(["مرة واحدة", "مرتين", "3 مرات"]);
  });
});
