import {
  escapePrintHtml as escapeHtml,
  getMadrasaPrintHeaderHtml,
  madrasaPrintHeaderCss,
} from "@/lib/madrasaPrintHeader";
import { getPrintThemeCss } from "@/lib/printTheme";
import {
  ATTENDANCE_TIMEZONE,
  movementCells,
  movementHeaders,
  movementNote,
} from "@/lib/attendanceMovements";

function table(headers, rows) {
  return `<table><thead><tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${headers.length}">کوئی ریکارڈ موجود نہیں۔</td></tr>`}</tbody></table>`;
}

// Caller must synchronously open about:blank from the original user click.
export async function printAttendanceReport(
  win,
  report,
  profile,
  movementsOnly = false,
) {
  // The shared header resolves the logo to an absolute media URL. Displaying
  // it as an <img> does not require CORS permission to read its bytes in JS.
  const brand = profile;
  const timezone = report.timezone || ATTENDANCE_TIMEZONE;
  const movements = report.movements || [];
  const summary = movementsOnly
    ? ""
    : table(
        ["طالب علم", "رجسٹریشن نمبر", "حاضر", "غیر حاضر", "رخصت", "فیصد"],
        (report.students || []).map((student) => [
          student.student_name,
          student.registration_number,
          student.present,
          student.absent,
          student.leave,
          `${student.percentage}%`,
        ]),
      );
  const totals = report.movement_totals;
  const totalsHtml = totals
    ? `<p>حرکات: ${escapeHtml(totals.events)} · مکمل دن: ${escapeHtml(totals.completed_days)} · نامکمل دن: ${escapeHtml(totals.incomplete_days)} · مکمل جوڑوں کے منٹ: ${escapeHtml(totals.completed_minutes)}</p>`
    : "";
  if (win.closed) throw new Error("پرنٹ ٹیب بند ہو گیا ہے۔");
  win.document.open();
  win.document
    .write(`<!doctype html><html lang="ur" dir="rtl"><head><meta charset="utf-8"><title>${escapeHtml(report.label || "حرکات رجسٹر")}</title><style>
    ${getPrintThemeCss(brand)}${madrasaPrintHeaderCss}
    :root{color-scheme:light}*{box-sizing:border-box}body{background:white;color:var(--print-sidebar);font-family:Arial,sans-serif;margin:0;font-size:11px}h2{margin-top:20px}table{width:100%;border-collapse:collapse;margin:12px 0;table-layout:auto}th,td{border:1px solid var(--print-primary-border);padding:5px;text-align:right;overflow-wrap:anywhere;font-size:10px}th{background:var(--print-primary-soft)}tr{break-inside:avoid}thead{display:table-header-group}p{line-height:1.7}.note{color:var(--print-sidebar-muted)}@page{size:A4 landscape;margin:10mm}@media print{body{print-color-adjust:exact}}
    </style></head><body>${getMadrasaPrintHeaderHtml(brand, { title: movementsOnly ? "داخلہ / خروج رجسٹر" : report.label, subtitle: `${report.class_name || ""} · ${report.date_from} تا ${report.date_to}` })}
    ${!movementsOnly ? `<p>حاضر: ${escapeHtml(report.totals?.present)} · غیر حاضر: ${escapeHtml(report.totals?.absent)} · رخصت: ${escapeHtml(report.totals?.leave)}</p>${summary}` : ""}
    <h2>داخلہ / خروج رجسٹر</h2><p class="note">${escapeHtml(movementNote)} مقام آخری درج شدہ حرکت کے مطابق ہے۔ اوقات: ${escapeHtml(timezone)}</p>${totalsHtml}
    ${!Array.isArray(report.movements) ? "<p>اس رپورٹ میں حرکات کا ڈیٹا دستیاب نہیں ہے۔</p>" : ""}
    ${movements.length >= 10000 ? "<p>رپورٹ کی حد ۱۰،۰۰۰ ریکارڈ ہے۔ مکمل تفصیل کے لیے کم مدت منتخب کریں۔</p>" : ""}
    ${table(
      movementHeaders,
      movements.map((row) => movementCells(row, timezone)),
    )}
    </body></html>`);
  win.document.close();
  try {
    await Promise.all(
      Array.from(win.document.images).map((image) => image.decode()),
    );
  } catch {
    throw new Error(
      "رپورٹ کا لوگو لوڈ نہیں ہو سکا۔ میڈیا سرور اور لوگو کا لنک چیک کریں۔",
    );
  }
  await win.document.fonts?.ready;
  if (win.closed) throw new Error("پرنٹ ٹیب بند ہو گیا ہے۔");
  win.focus();
  win.print();
}
