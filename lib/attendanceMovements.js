// The documented institution timezone is used until the API supplies its timezone.
export const ATTENDANCE_TIMEZONE = "Asia/Karachi";
export const movementSlots = [
  { key: "entry_1", label: "داخلہ ۱" },
  { key: "exit_1", label: "خروج ۱" },
  { key: "entry_2", label: "داخلہ ۲" },
  { key: "exit_2", label: "خروج ۲" },
];
export const attendanceStatusLabels = {
  unmarked: "غیر درج",
  present: "حاضر",
  absent: "غیر حاضر",
  leave: "رخصت",
  late: "تاخیر",
  sick: "بیمار",
  outside: "ادارے سے باہر",
  half_day: "نصف دن",
  official_duty: "سرکاری ڈیوٹی",
};
export const movementNote =
  "حاضر دن کا مطلب چار مکمل اندراجات نہیں۔ دورانیہ صرف مکمل داخلہ / خروج کے جوڑوں کا ہے؛ کھلے داخلے کا وقت شامل نہیں۔";

export function attendanceDate(timezone = ATTENDANCE_TIMEZONE) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function formatMovementTime(value, timezone = ATTENDANCE_TIMEZONE) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function movementSource(row, index) {
  const event = row.events?.find((item) => item.sequence === index + 1);
  return event?.source === "manual"
    ? "دستی"
    : event?.source === "scan"
      ? "اسکین"
      : "—";
}

export function movementLocation(row) {
  return row.location === "inside"
    ? "اندر"
    : row.location === "outside"
      ? "باہر"
      : "کوئی اندراج نہیں";
}

export const movementHeaders = [
  "تاریخ",
  "طالب علم",
  "رجسٹریشن نمبر",
  "جماعت",
  "روزانہ حیثیت",
  ...movementSlots.flatMap((slot) => [slot.label, `${slot.label} ماخذ`]),
  "اندراجات / 4",
  "تکمیل",
  "مکمل جوڑوں کے منٹ",
  "آخری حرکت کے مطابق مقام",
];

export function movementCells(row, timezone) {
  return [
    row.date,
    row.student_name,
    row.registration_number,
    row.class_name,
    attendanceStatusLabels[row.status] || row.status,
    ...movementSlots.flatMap((slot, index) => [
      formatMovementTime(row[slot.key], timezone),
      movementSource(row, index),
    ]),
    `${row.event_count ?? 0}/4`,
    row.complete ? "مکمل" : "نامکمل",
    row.completed_minutes ?? 0,
    movementLocation(row),
  ];
}

export function getMovementCsv(rows, timezone = ATTENDANCE_TIMEZONE) {
  const cell = (value) => {
    let text = String(value ?? "");
    // Quote CSV delimiters AND neutralize formulas, including leading whitespace/control characters.
    if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text))
      text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  return (
    "\uFEFF" +
    [
      [...movementHeaders, "ٹائم زون"],
      ...rows.map((row) => [...movementCells(row, timezone), timezone]),
    ]
      .map((row) => row.map(cell).join(","))
      .join("\r\n")
  );
}
