/** Arabic counted nouns: "امتحان واحد", "امتحانان", "3 امتحانات", "11 امتحانًا", "100 امتحان". */
interface Noun {
  one: string;
  two: string;
  few: string;
  many: string;
  other: string;
}

const NOUNS = {
  exam: { one: "امتحان واحد", two: "امتحانان", few: "امتحانات", many: "امتحانًا", other: "امتحان" },
  question: { one: "سؤال واحد", two: "سؤالان", few: "أسئلة", many: "سؤالًا", other: "سؤال" },
  minute: { one: "دقيقة واحدة", two: "دقيقتان", few: "دقائق", many: "دقيقة", other: "دقيقة" },
  point: { one: "درجة واحدة", two: "درجتان", few: "درجات", many: "درجة", other: "درجة" },
  student: { one: "طالب واحد", two: "طالبان", few: "طلاب", many: "طالبًا", other: "طالب" },
  chapter: { one: "فصل واحد", two: "فصلان", few: "فصول", many: "فصلًا", other: "فصل" },
  lesson: { one: "درس واحد", two: "درسان", few: "دروس", many: "درسًا", other: "درس" },
  time: { one: "مرة واحدة", two: "مرتين", few: "مرات", many: "مرة", other: "مرة" },
} satisfies Record<string, Noun>;

const rules = new Intl.PluralRules("ar");

export function arabicCount(n: number, noun: keyof typeof NOUNS): string {
  const forms: Noun = NOUNS[noun];
  const rule = rules.select(n);
  if (rule === "one" || rule === "two") return forms[rule];
  return `${n} ${rule === "zero" ? forms.other : forms[rule]}`;
}
