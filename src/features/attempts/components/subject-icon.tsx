import { Atom, BookOpen, Calculator, Dna, FlaskConical, Globe, Landmark, Languages, Mountain, PenLine, type LucideIcon } from "lucide-react";

/** Matched against the subject's slug and Arabic name, so subjects a teacher adds by hand get an icon too. */
const ICONS: [RegExp, LucideIcon][] = [
  [/physic|فيزياء/i, Atom],
  [/chem|كيمياء/i, FlaskConical],
  [/bio|أحياء|احياء/i, Dna],
  [/math|algebra|calculus|رياض|جبر|تفاضل/i, Calculator],
  [/geolog|جيولوج/i, Mountain],
  [/geograph|جغراف/i, Globe],
  [/histor|تاريخ/i, Landmark],
  [/english|french|german|italian|إنجليز|انجليز|فرنس|ألمان|إيطال/i, Languages],
  [/arabic|عرب/i, PenLine],
];

export function SubjectIcon({ slug, nameAr, className }: { slug: string; nameAr: string; className?: string }) {
  const Icon = ICONS.find(([pattern]) => pattern.test(slug) || pattern.test(nameAr))?.[1] ?? BookOpen;
  return <Icon className={className} aria-hidden="true" />;
}
