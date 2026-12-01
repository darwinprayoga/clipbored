/**
 * Natural-language quick add for tasks: "Call Evan tomorrow 4pm p1" becomes a
 * task named "Call Evan" with a deadline and a priority. Pure and locale-free
 * (keywords for en / id / es / fr / zh are matched side by side).
 */

export interface QuickAddResult {
  text: string;
  /** epoch ms, 0 when no date or time was recognised */
  deadline: number;
  /** "1".."9", or "-" when none was given */
  priority: string;
}

const DEFAULT_HOUR = 9; // a date without a time means "that morning"

const WEEKDAYS: Record<string, number> = {
  sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3, thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5, sat: 6, saturday: 6,
  // id
  minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, sabtu: 6,
  // es
  domingo: 0, lunes: 1, martes: 2, "miércoles": 3, miercoles: 3, jueves: 4, viernes: 5, "sábado": 6, sabado: 6,
  // fr
  dimanche: 0, lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6,
};

const MONTHS: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
  may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7,
  sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10,
  dec: 11, december: 11,
};

/** Day words → offset in days from today. */
const DAY_WORDS: [RegExp, number][] = [
  [/(?<![\p{L}\p{N}])(today|tonight|hari ini|hoy|aujourd'hui|aujourd’hui)(?![\p{L}\p{N}])/iu, 0],
  [/(?<![\p{L}\p{N}])(tomorrow|tmrw|tmr|besok|mañana|manana|demain)(?![\p{L}\p{N}])/iu, 1],
  [/(?<![\p{L}\p{N}])(lusa|pasado mañana|après-demain|apres-demain)(?![\p{L}\p{N}])/iu, 2],
  [/今天|今晚/u, 0],
  [/明天/u, 1],
  [/后天|後天/u, 2],
];

const UNIT_MS: Record<string, number> = {
  m: 60_000, min: 60_000, mins: 60_000, minute: 60_000, minutes: 60_000, menit: 60_000,
  h: 3_600_000, hr: 3_600_000, hrs: 3_600_000, hour: 3_600_000, hours: 3_600_000, jam: 3_600_000,
  d: 86_400_000, day: 86_400_000, days: 86_400_000, hari: 86_400_000,
  w: 604_800_000, wk: 604_800_000, week: 604_800_000, weeks: 604_800_000, minggu: 604_800_000,
};

const B = "(?<![\\p{L}\\p{N}])"; // word start that also works for accented letters
const E = "(?![\\p{L}\\p{N}])";

const tidy = (s: string) =>
  s
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "")
    .trim();

export function parseQuickAdd(input: string, now: Date = new Date()): QuickAddResult {
  let rest = ` ${input} `;
  let priority = "-";
  let day: Date | null = null; // midnight of the chosen day
  let minutes: number | null = null; // minutes after midnight
  let absolute: number | null = null; // "in 2 hours"

  const take = (re: RegExp, use: (m: RegExpMatchArray) => boolean | void) => {
    const m = rest.match(re);
    if (!m || m.index === undefined) return;
    if (use(m) === false) return;
    rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`;
  };

  const startOfDay = (offset: number) => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return d;
  };

  // priority: p1..p9 or !1..!9
  take(new RegExp(`${B}p([1-9])${E}|(?<=\\s)!([1-9])${E}`, "iu"), (m) => {
    priority = m[1] ?? m[2];
  });

  // relative: "in 2 hours", "in 30 min", "dalam 3 hari"
  take(
    new RegExp(`${B}(?:in|dalam|en|dans)\\s+(\\d{1,3})\\s*(${Object.keys(UNIT_MS).join("|")})${E}`, "iu"),
    (m) => {
      absolute = now.getTime() + Number(m[1]) * UNIT_MS[m[2].toLowerCase()];
    },
  );

  // day words
  for (const [re, offset] of DAY_WORDS) {
    if (day) break;
    take(re, () => {
      day = startOfDay(offset);
    });
  }

  // weekdays: "friday", "next mon", "on tuesday"
  if (!day) {
    take(
      new RegExp(`${B}(?:(?:on|next|this)\\s+)?(${Object.keys(WEEKDAYS).join("|")})${E}`, "iu"),
      (m) => {
        const target = WEEKDAYS[m[1].toLowerCase()];
        const diff = (target - now.getDay() + 7) % 7 || 7; // always in the future
        day = startOfDay(diff);
      },
    );
  }

  // month dates: "dec 5", "5 dec", "december 5th"
  if (!day) {
    const months = Object.keys(MONTHS).join("|");
    const set = (monthName: string, dayNum: string) => {
      const n = Number(dayNum);
      if (n < 1 || n > 31) return false;
      const d = new Date(now.getFullYear(), MONTHS[monthName.toLowerCase()], n);
      if (d.getTime() < startOfDay(0).getTime()) d.setFullYear(d.getFullYear() + 1);
      day = d;
    };
    take(new RegExp(`${B}(?:on\\s+)?(${months})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?${E}`, "iu"), (m) => set(m[1], m[2]));
    if (!day) {
      take(new RegExp(`${B}(?:on\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(${months})${E}`, "iu"), (m) => set(m[2], m[1]));
    }
  }

  // times: "4pm", "4:30 pm", "at 16:30", "jam 9"
  take(new RegExp(`${B}(?:(?:at|@|jam|pukul|a las|à)\\s*)?(\\d{1,2})(?::|\\.)(\\d{2})\\s*(am|pm)?${E}`, "iu"), (m) => {
    let h = Number(m[1]);
    const min = Number(m[2]);
    const ap = m[3]?.toLowerCase();
    if (h > 23 || min > 59 || (ap && (h < 1 || h > 12))) return false;
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    minutes = h * 60 + min;
  });
  if (minutes === null) {
    take(new RegExp(`${B}(?:(?:at|@)\\s*)?(\\d{1,2})\\s*(am|pm)${E}`, "iu"), (m) => {
      let h = Number(m[1]);
      if (h < 1 || h > 12) return false;
      const ap = m[2].toLowerCase();
      if (ap === "pm" && h < 12) h += 12;
      if (ap === "am" && h === 12) h = 0;
      minutes = h * 60;
    });
  }
  if (minutes === null) {
    // a bare hour only counts after an explicit marker: "at 4", "jam 9"
    take(new RegExp(`${B}(?:at|@|jam|pukul)\\s*(\\d{1,2})${E}`, "iu"), (m) => {
      const h = Number(m[1]);
      if (h > 23) return false;
      minutes = h * 60;
    });
  }
  if (minutes === null) {
    take(new RegExp(`${B}(noon|midday)${E}`, "iu"), () => {
      minutes = 12 * 60;
    });
    take(new RegExp(`${B}midnight${E}`, "iu"), () => {
      minutes = 0;
      if (!day) day = startOfDay(1);
    });
  }

  let deadline = 0;
  if (absolute !== null) {
    deadline = absolute;
  } else if (day || minutes !== null) {
    const d = new Date((day as Date | null) ?? startOfDay(0));
    const mins = minutes ?? DEFAULT_HOUR * 60;
    d.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
    // a time that already passed today means tomorrow
    if (!day && d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
    deadline = d.getTime();
  }

  const text = tidy(rest);
  // Never return an empty task: if everything was "consumed", keep the input
  if (!text) return { text: input.trim(), deadline: 0, priority: "-" };
  return { text, deadline, priority };
}
