"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import DailyMovementTable from "@/components/dashboard/attendance/DailyMovementTable";
import AttendanceReportButton from "@/components/dashboard/attendance/AttendanceReportButton";
import {
  ATTENDANCE_TIMEZONE,
  getMovementCsv,
  movementNote,
} from "@/lib/attendanceMovements";
import { toast } from "@/lib/toast";

export default function MovementReportRegister({ report, disabled }) {
  const [page, setPage] = useState(1);
  const rows = report.movements || [];
  const timezone = report.timezone || ATTENDANCE_TIMEZONE;
  const pageCount = Math.max(1, Math.ceil(rows.length / 25));
  const currentPage = Math.min(page, pageCount);
  const totals = report.movement_totals;
  function download() {
    try {
      const url = URL.createObjectURL(
        new Blob([getMovementCsv(rows, timezone)], {
          type: "text/csv;charset=utf-8;",
        }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `attendance-movements-${report.date_from}-${report.date_to}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("حرکات CSV تیار ہو گئی");
    } catch {
      toast.error("CSV تیار نہیں ہو سکی");
    }
  }
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="space-y-3 p-5">
        <h2 className="font-bold">داخلہ / خروج رجسٹر</h2>
        <p className="text-sm text-muted-foreground">
          <span dir="ltr">{report.date_from}</span> تا{" "}
          <span dir="ltr">{report.date_to}</span> · {rows.length} ریکارڈ ·{" "}
          {movementNote}
        </p>
        {totals && (
          <p className="text-sm">
            حرکات: {totals.events} · مکمل دن: {totals.completed_days} · نامکمل
            دن: {totals.incomplete_days} · مکمل جوڑوں کے منٹ:{" "}
            {totals.completed_minutes}
          </p>
        )}
        {rows.length >= 10000 && (
          <p role="alert" className="text-sm text-warning">
            رپورٹ کی حد ۱۰،۰۰۰ ریکارڈ ہے؛ مکمل تفصیل کے لیے کم مدت منتخب کریں۔
          </p>
        )}
        {!Array.isArray(report.movements) && (
          <p role="alert" className="text-sm text-warning">
            اس رپورٹ میں حرکات کا ڈیٹا دستیاب نہیں ہے۔
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <AttendanceReportButton
            report={report}
            movementsOnly
            disabled={disabled || !Array.isArray(report.movements)}
          />
          <Button
            variant="outline"
            onClick={download}
            disabled={disabled || !rows.length}
          >
            حرکات CSV
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          پرنٹ اور CSV میں اس رپورٹ کے تمام دستیاب صفحات شامل ہیں، صرف موجودہ
          صفحہ نہیں۔
        </p>
      </div>
      <DailyMovementTable
        rows={rows.slice((currentPage - 1) * 25, currentPage * 25)}
        timezone={timezone}
      />
      <div className="flex items-center justify-between border-t border-border p-4">
        <Button
          variant="outline"
          disabled={currentPage <= 1}
          onClick={() => setPage(currentPage - 1)}
        >
          پچھلا
        </Button>
        <span className="text-sm">
          صفحہ {currentPage} / {pageCount}
        </span>
        <Button
          variant="outline"
          disabled={currentPage >= pageCount}
          onClick={() => setPage(currentPage + 1)}
        >
          اگلا
        </Button>
      </div>
    </section>
  );
}
