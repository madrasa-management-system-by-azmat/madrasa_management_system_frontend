import {
  ATTENDANCE_TIMEZONE,
  attendanceStatusLabels,
  formatMovementTime,
  movementLocation,
  movementSlots,
  movementSource,
} from "@/lib/attendanceMovements";

export default function DailyMovementTable({
  rows = [],
  timezone = ATTENDANCE_TIMEZONE,
  renderActions,
  entityType = "student",
}) {
  const isStaff = entityType === "staff";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-275 text-right text-sm" dir="rtl">
        <caption className="p-3 text-right text-xs text-muted-foreground">
          اوقات: <span dir="ltr">{timezone}</span> · مقام آخری درج شدہ حرکت کے
          مطابق ہے، تاریخی دن کا موجودہ مقام نہیں۔
        </caption>
        <thead className="border-y border-border bg-muted/50 text-xs text-muted-foreground">
          <tr>
            {[
              "تاریخ",
              isStaff ? "استاد" : "طالب علم",
              isStaff ? "شناختی کوڈ" : "رجسٹریشن نمبر",
              isStaff ? "قابلیت / اختصاص" : "جماعت",
              "روزانہ حیثیت",
              ...movementSlots.map((slot) => slot.label),
              "اندراجات",
              "مکمل جوڑوں کے منٹ",
              "آخری حرکت: مقام",
              ...(renderActions ? ["دستی کارروائی"] : []),
            ].map((label) => (
              <th
                key={label}
                scope="col"
                className="whitespace-nowrap px-3 py-4"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={`${isStaff ? row.staff : row.student}-${row.date}`}>
              <td className="whitespace-nowrap px-3 py-4" dir="ltr">
                {row.date}
              </td>
              <td className="px-3 py-4 font-semibold">
                {isStaff ? row.staff_name : row.student_name}
              </td>
              <td className="px-3 py-4" dir="ltr">
                {isStaff ? row.staff_code : row.registration_number}
              </td>
              <td className="px-3 py-4">
                {isStaff
                  ? [row.religious_education, row.specialization]
                      .filter(Boolean)
                      .join(" · ") || "—"
                  : row.class_name || "—"}
              </td>
              <td className="px-3 py-4">
                {attendanceStatusLabels[row.status] || row.status}
              </td>
              {movementSlots.map((slot, index) => (
                <td key={slot.key} className="px-3 py-4">
                  <span
                    className="block whitespace-nowrap tabular-nums"
                    dir="ltr"
                  >
                    {formatMovementTime(row[slot.key], timezone)}
                  </span>
                  {row[slot.key] && (
                    <span
                      className="mt-1 block text-xs text-muted-foreground"
                      title={
                        row.events?.find(
                          (event) => event.sequence === index + 1,
                        )?.reason || undefined
                      }
                    >
                      {movementSource(row, index)}
                    </span>
                  )}
                </td>
              ))}
              <td className="px-3 py-4">
                <span dir="ltr">{row.event_count ?? 0}/4</span>
                <span
                  className={`block text-xs ${row.complete ? "text-success" : "text-muted-foreground"}`}
                >
                  {row.complete ? "مکمل" : "نامکمل"}
                </span>
              </td>
              <td className="px-3 py-4 tabular-nums" dir="ltr">
                {row.completed_minutes ?? 0}
              </td>
              <td className="px-3 py-4">{movementLocation(row)}</td>
              {renderActions && (
                <td className="px-3 py-4">{renderActions(row)}</td>
              )}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td
                colSpan={renderActions ? 13 : 12}
                className="p-8 text-center text-muted-foreground"
              >
                کوئی ریکارڈ موجود نہیں۔
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
