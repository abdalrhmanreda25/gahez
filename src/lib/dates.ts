const day = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "long", timeZone: "Africa/Cairo" });

/** "19 ديسمبر", on Egypt's calendar day whatever the server's time zone. */
export const arabicDay = (ms: number) => day.format(ms);
