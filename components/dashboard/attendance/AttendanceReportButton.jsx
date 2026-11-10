"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMadrasaProfile } from "@/hooks/useSettings";
import { printAttendanceReport } from "@/lib/attendanceReportPrint";
import { getApiErrorMessage, toast } from "@/lib/toast";

export default function AttendanceReportButton({
  report,
  disabled = false,
  movementsOnly = false,
}) {
  const { data: profile } = useMadrasaProfile();
  async function printReport() {
    if (!report) return;
    const win = window.open("about:blank", "_blank");
    if (!win) {
      toast.error("پرنٹ ٹیب نہیں کھل سکا", "Browser میں popups کی اجازت دیں۔");
      return;
    }
    win.opener = null;
    try {
      await printAttendanceReport(win, report, profile, movementsOnly);
    } catch (error) {
      win.close();
      toast.error(
        "رپورٹ پرنٹ نہیں ہو سکی",
        getApiErrorMessage(error, "تصاویر یا رپورٹ لوڈ نہیں ہو سکی۔"),
      );
    }
  }
  return (
    <Button
      type="button"
      variant="outline"
      onClick={printReport}
      disabled={disabled || !report}
    >
      <Printer />
      {movementsOnly ? "حرکات رجسٹر پرنٹ کریں" : "رپورٹ پرنٹ کریں"}
    </Button>
  );
}
