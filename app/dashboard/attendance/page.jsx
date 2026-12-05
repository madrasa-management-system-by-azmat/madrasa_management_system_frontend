"use client";

import { useEffect, useState } from "react";
import { useAuthContext } from "@/context/AuthContext";
import { ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAcademicClasses } from "@/hooks/useAcademics";
import {
  useSaveStudentAttendance,
  useDailyStaffAttendance,
  useDailyStudentAttendance,
} from "@/hooks/useAttendance";
import DailyMovementTable from "@/components/dashboard/attendance/DailyMovementTable";
import ManualMovementDialog from "@/components/dashboard/attendance/ManualMovementDialog";
import {
  ATTENDANCE_TIMEZONE,
  attendanceDate,
  attendanceStatusLabels,
  movementNote,
} from "@/lib/attendanceMovements";
import { getApiErrorMessage, toast } from "@/lib/toast";
import { getAuthSession } from "@/lib/authStorage";

const inputClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-right text-sm outline-none focus:ring-3 focus:ring-ring/50";
function StatusControl({ row, disabled }) {
  const [status, setStatus] = useState("");
  const save = useSaveStudentAttendance();
  async function submit() {
    if (!status || row.event_count || disabled || save.isPending) return;
    try {
      await save.mutateAsync([
        {
          student: row.student,
          date: row.date,
          status,
          remarks: row.remarks || "",
        },
      ]);
      setStatus("");
      toast.success("روزانہ حیثیت محفوظ ہو گئی");
    } catch (error) {
      toast.error(
        "حیثیت محفوظ نہیں ہو سکی",
        getApiErrorMessage(error, "ریکارڈ تازہ کر کے دوبارہ کوشش کریں۔"),
      );
    }
  }
  if (row.event_count)
    return (
      <p className="text-xs text-muted-foreground">
        حرکات موجود ہیں؛ متضاد دستی حیثیت ممنوع ہے۔
      </p>
    );
  return (
    <div className="flex min-w-56 gap-2">
      <select
        aria-label={`${row.student_name} کی دستی روزانہ حیثیت`}
        value={status}
        onChange={(event) => setStatus(event.target.value)}
        disabled={disabled || save.isPending}
        className={inputClass}
      >
        <option value="">حیثیت منتخب کریں</option>
        {Object.entries(attendanceStatusLabels)
          .filter(([key]) => key !== "unmarked")
          .map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
      </select>
      <Button
        type="button"
        variant="outline"
        onClick={submit}
        disabled={disabled || !status || save.isPending}
      >
        محفوظ
      </Button>
    </div>
  );
}

export default function AttendancePage() {
  const { hasPermission, isReady } = useAuthContext();
  const canManage = hasPermission("attendance.manage");
  const canView = canManage || hasPermission("attendance.view");
  const canViewClasses =
    hasPermission("academics.view") || hasPermission("academics.manage");
  function openScanner() {
    const tab = window.open("about:blank", "_blank");
    if (!tab) {
      toast.error(
        "اسکینر ٹیب نہیں کھل سکا",
        "Browser میں popups کی اجازت دیں۔",
      );
      return;
    }
    // Session-only sign-ins must survive the new tab without exposing tokens in URLs.
    // Copy only this application's session, never put tokens in URLs.
    const session = getAuthSession();
    if (session && !session.remember) {
      tab.sessionStorage.setItem(
        "madrasa-auth-session",
        JSON.stringify(session),
      );
    }
    tab.opener = null;
    tab.location.replace("/dashboard/attendance/scanner");
  }
  const [targetType, setTargetType] = useState("student"); // "student" | "staff"
  const [academicClassId, setAcademicClassId] = useState("");
  const [date, setDate] = useState(() => attendanceDate());
  const [page, setPage] = useState(1);
  const [selectedRow, setSelectedRow] = useState(null);
  const { data: classes = [], error: classError } = useAcademicClasses({
    enabled: canView && canViewClasses && targetType === "student",
  });
  const studentQuery = useDailyStudentAttendance(
    {
      date_from: date,
      date_to: date,
      academic_class: academicClassId || undefined,
      page,
      page_size: 25,
    },
    canView && targetType === "student",
  );
  const staffQuery = useDailyStaffAttendance(
    {
      date_from: date,
      date_to: date,
      page,
      page_size: 25,
    },
    canView && targetType === "staff",
  );
  const { data, isLoading, isFetching, error, refetch } =
    targetType === "staff" ? staffQuery : studentQuery;
  const timezone = data?.timezone || ATTENDANCE_TIMEZONE;
  useEffect(() => {
    if (error)
      toast.error(
        "حاضری لوڈ نہیں ہو سکی",
        getApiErrorMessage(
          error,
          "نیٹ ورک یا سرور کی خرابی؛ دوبارہ کوشش کریں۔",
        ),
      );
  }, [error]);
  if (!isReady) return <Skeleton className="h-52 w-full" />;
  if (!canView)
    return (
      <p dir="rtl" role="alert">
        حاضری دیکھنے کی اجازت نہیں ہے۔
      </p>
    );
  return (
    <div dir="rtl" className="space-y-6 lg:space-y-8">
      <header>
        <p className="flex items-center gap-2 text-sm font-medium text-primary">
          <ClipboardCheck className="size-4" />
          حاضری کا انتظام
        </p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">روزانہ حاضری</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {hasPermission("attendance.manage") && (
            <Button type="button" onClick={openScanner}>
              QR اسکین حاضری — نئے ٹیب میں کھولیں
            </Button>
          )}
          <div className="inline-flex rounded-xl border border-border bg-muted p-1">
            {[
              { id: "student", label: "طلبہ حاضری" },
              { id: "staff", label: "اساتذہ حاضری" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setTargetType(tab.id);
                  setPage(1);
                  setSelectedRow(null);
                }}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  targetType === tab.id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{movementNote}</p>
      </header>
      <section className="rounded-xl border border-border bg-card p-5">
        <div
          className={`grid gap-4 ${targetType === "student" ? "md:grid-cols-[1fr_1fr_auto]" : "md:grid-cols-[1fr_auto]"}`}
        >
          {targetType === "student" && (
            <label className="grid gap-2 text-sm font-medium">
              جماعت
              <select
                value={academicClassId}
                disabled={!canViewClasses || Boolean(classError)}
                onChange={(event) => {
                  setAcademicClassId(event.target.value);
                  setPage(1);
                }}
                className={inputClass}
              >
                <option value="">تمام جماعتیں</option>
                {classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {item.department_name}
                  </option>
                ))}
              </select>
              {(!canViewClasses || classError) && (
                <span className="text-xs text-muted-foreground">
                  جماعت کی فہرست دستیاب نہیں؛ تمام جماعتوں کا رجسٹر دکھایا جائے
                  گا۔
                </span>
              )}
            </label>
          )}
          <label className="grid gap-2 text-sm font-medium">
            تاریخ
            <input
              type="date"
              value={date}
              max={attendanceDate(timezone)}
              onChange={(event) => {
                setDate(event.target.value);
                setPage(1);
              }}
              dir="ltr"
              className={inputClass}
            />
          </label>
          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => refetch()}
              disabled={isFetching || !date}
            >
              تازہ کریں
            </Button>
          </div>
        </div>
      </section>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {getApiErrorMessage(error, "رجسٹر دستیاب نہیں۔")}{" "}
          {data ? "دکھایا گیا ریکارڈ پرانا ہو سکتا ہے۔" : ""}
        </p>
      )}
      {!date ? (
        <p className="text-muted-foreground">تاریخ منتخب کریں۔</p>
      ) : isLoading ? (
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-16 w-full" />
          ))}
        </section>
      ) : (
        data && (
          <section className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="p-5 text-sm text-muted-foreground">
              {targetType === "staff"
                ? `کل اساتذہ: ${data.count}`
                : `کل طلبہ: ${data.count}`}{" "}
              · ہر ۱۵ سیکنڈ اور ٹیب پر واپس آنے پر خودکار تازہ کاری۔ غیر درج
              حاضری خود بخود حاضر نہیں بنتی۔
            </div>
            <DailyMovementTable
              entityType={targetType}
              rows={data.results}
              timezone={timezone}
              renderActions={
                canManage && targetType === "student"
                  ? (row) => (
                      <div className="space-y-2">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={
                            row.event_count >= 4 || Boolean(error) || isFetching
                          }
                          onClick={() => setSelectedRow(row)}
                        >
                          {row.event_count >= 4
                            ? "چار حرکات مکمل"
                            : "دستی حرکت شامل کریں"}
                        </Button>
                        <StatusControl
                          key={`${row.student}-${row.date}-${row.status}-${row.event_count}`}
                          row={row}
                          disabled={Boolean(error) || isFetching}
                        />
                      </div>
                    )
                  : undefined
              }
            />
            <div className="flex items-center justify-between gap-3 border-t border-border p-4">
              <Button
                variant="outline"
                disabled={!data.previous_page || isFetching}
                onClick={() => setPage(data.previous_page)}
              >
                پچھلا
              </Button>
              <span className="text-sm">
                صفحہ {page} / {Math.max(1, Math.ceil(data.count / 25))}
              </span>
              <Button
                variant="outline"
                disabled={!data.next_page || isFetching}
                onClick={() => setPage(data.next_page)}
              >
                اگلا
              </Button>
            </div>
          </section>
        )
      )}
      {selectedRow && canManage && (
        <ManualMovementDialog
          key={`${selectedRow.student}-${selectedRow.date}`}
          row={selectedRow}
          timezone={timezone}
          onClose={() => setSelectedRow(null)}
          refresh={refetch}
        />
      )}
    </div>
  );
}
