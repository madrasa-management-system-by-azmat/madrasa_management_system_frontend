/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  QrCode,
  RefreshCw,
  ScanLine,
  User,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthContext } from "@/context/AuthContext";
import {
  getStaffScannerHistory,
  getStudentScannerHistory,
  submitStaffAttendanceScan,
  submitStudentAttendanceScan,
} from "@/lib/api/attendance";
import { getMediaUrl } from "@/lib/apiClient";
import { getApiErrorMessage, toast } from "@/lib/toast";
import DailyMovementTable from "@/components/dashboard/attendance/DailyMovementTable";
import {
  useDailyStaffAttendance,
  useDailyStudentAttendance,
} from "@/hooks/useAttendance";

const time = (value, zone) =>
  new Intl.DateTimeFormat("en-PK", {
    timeZone: zone || "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(new Date(value));

const isTeacherCode = (rawCode) => /^TCH-/i.test(String(rawCode || "").trim());

function playBeep(type = "success") {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === "success") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.setValueAtTime(220, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
  } catch {
    // Audio context not allowed or not supported
  }
}

const SCAN_SLOTS = [
  { seq: 1, key: "entry_1", label: "آمد 1", isExit: false },
  { seq: 2, key: "exit_1", label: "روانگی 1", isExit: true },
  { seq: 3, key: "entry_2", label: "آمد 2", isExit: false },
  { seq: 4, key: "exit_2", label: "روانگی 2", isExit: true },
];

export default function AttendanceScannerPage() {
  const { user, hasPermission } = useAuthContext();
  const allowed =
    hasPermission("attendance.manage") && user?.role !== "guardian";

  const input = useRef(null);
  const busy = useRef(false);
  const scanTimer = useRef(null);
  const unresolvedScan = useRef(null);

  const [scanMode, setScanMode] = useState("auto"); // "auto" | "student" | "teacher"
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [lastRecord, setLastRecord] = useState(null); // { kind: "student" | "teacher", scan, daily }
  const [failure, setFailure] = useState(null);
  const [studentDailyPage, setStudentDailyPage] = useState(1);
  const [staffDailyPage, setStaffDailyPage] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState("all"); // "all" | "teacher-scans" | "student-scans" | "student-daily" | "staff-daily"

  const client = useQueryClient();

  const studentHistory = useQuery({
    queryKey: ["scanner-history", user?.madrasa_id, user?.id],
    queryFn: getStudentScannerHistory,
    enabled: allowed,
    refetchInterval: 12000,
  });

  const staffHistory = useQuery({
    queryKey: ["staff-scanner-history", user?.madrasa_id, user?.id],
    queryFn: getStaffScannerHistory,
    enabled: allowed,
    refetchInterval: 12000,
  });

  const activeDate = studentHistory.data?.date || staffHistory.data?.date;
  const activeTimezone =
    studentHistory.data?.timezone ||
    staffHistory.data?.timezone ||
    "Asia/Karachi";

  const studentDaily = useDailyStudentAttendance(
    {
      date_from: activeDate,
      date_to: activeDate,
      page: studentDailyPage,
    },
    allowed,
  );

  const staffDaily = useDailyStaffAttendance(
    {
      date_from: activeDate,
      date_to: activeDate,
      page: staffDailyPage,
    },
    allowed,
  );

  useEffect(() => () => window.clearTimeout(scanTimer.current), []);

  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function queueScan(value) {
    window.clearTimeout(scanTimer.current);
    setCode(value);
    if (!value.trim() || busy.current || unresolvedScan.current) return;
    scanTimer.current = window.setTimeout(() => saveScannedCode(value), 450);
  }

  function resolveTargetKind(rawCode) {
    if (scanMode === "teacher") return "teacher";
    if (scanMode === "student") return "student";
    return isTeacherCode(rawCode) ? "teacher" : "student";
  }

  function saveScannedCode(value) {
    window.clearTimeout(scanTimer.current);
    const trimmed = value.trim();
    if (!allowed || !trimmed || busy.current || unresolvedScan.current) return;
    const kind = resolveTargetKind(trimmed);
    const requestId = crypto.randomUUID();
    const payload =
      kind === "teacher"
        ? { staff_id: trimmed, request_id: requestId }
        : { student_id: trimmed, request_id: requestId };
    submit({ kind, payload });
  }

  async function submit({ kind, payload }) {
    window.clearTimeout(scanTimer.current);
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setFailure(null);
    try {
      const data =
        kind === "teacher"
          ? await submitStaffAttendanceScan(payload)
          : await submitStudentAttendanceScan(payload);

      setLastRecord({ kind, scan: data.scan, daily: data.daily });
      unresolvedScan.current = null;
      setCode("");

      if (soundEnabled) {
        playBeep("success");
      }

      const personName =
        kind === "teacher" ? data.scan.staff_name : data.scan.student_name;
      const roleTag = kind === "teacher" ? "استاد" : "طالب علم";
      toast.success(
        data.replayed ? "اسکین پہلے ہی محفوظ ہے" : "حاضری درج ہو گئی",
        `${roleTag}: ${personName} — ${data.scan.direction === "entry" ? "داخلہ" : "خروج"} (${data.scan.sequence}/4)`,
      );

      if (kind === "teacher") {
        client.invalidateQueries({ queryKey: ["staff-scanner-history"] });
        client.invalidateQueries({ queryKey: ["staff-attendance"] });
        client.invalidateQueries({ queryKey: ["staff-attendance-daily"] });
      } else {
        client.invalidateQueries({ queryKey: ["scanner-history"] });
        client.invalidateQueries({ queryKey: ["student-attendance"] });
        client.invalidateQueries({ queryKey: ["student-attendance-daily"] });
      }
    } catch (error) {
      if (soundEnabled) {
        playBeep("error");
      }
      const retryable = !error.response || error.response.status >= 500;
      unresolvedScan.current = retryable ? { kind, payload } : null;
      const message = getApiErrorMessage(error, "اسکین محفوظ نہیں ہو سکا۔");
      setFailure({
        message,
        retryTarget: retryable ? { kind, payload } : null,
      });
      toast.error("اسکین محفوظ نہیں ہوا", message);
      if (!retryable) setCode("");
    } finally {
      busy.current = false;
      setSaving(false);
      requestAnimationFrame(() => input.current?.focus());
    }
  }

  if (!allowed)
    return (
      <div dir="rtl" className="mx-auto max-w-2xl p-6">
        <p className="rounded-2xl border border-destructive/50 bg-destructive/10 p-6 text-destructive font-semibold">
          آپ کو اسکین حاضری درج کرنے کی اجازت نہیں ہے۔
        </p>
      </div>
    );

  const studentScans = (studentHistory.data?.results || []).map((scan) => ({
    ...scan,
    _kind: "student",
    _name: scan.student_name,
    _code: scan.student_id,
    _meta: scan.class_name || "—",
  }));

  const staffScans = (staffHistory.data?.results || []).map((scan) => ({
    ...scan,
    _kind: "teacher",
    _name: scan.staff_name,
    _code: scan.staff_id,
    _meta:
      [scan.religious_education, scan.specialization]
        .filter(Boolean)
        .join(" · ") || "استاد",
  }));

  const combinedScans = [...studentScans, ...staffScans].sort(
    (a, b) => new Date(b.scanned_at) - new Date(a.scanned_at),
  );

  const displayedScans =
    activeTab === "teacher-scans"
      ? staffScans
      : activeTab === "student-scans"
        ? studentScans
        : combinedScans;

  const totalCombinedScans =
    (studentHistory.data?.total_scans ?? 0) +
    (staffHistory.data?.total_scans ?? 0);

  const last = lastRecord?.scan || null;
  const lastDaily = lastRecord?.daily || null;
  const lastIsTeacher = lastRecord?.kind === "teacher";

  const scanPlaceholder =
    scanMode === "teacher"
      ? "TCH-0001"
      : scanMode === "student"
        ? "M2-ST-0001"
        : "M2-ST-0001 / TCH-0001";

  return (
    <div dir="rtl" className="mx-auto max-w-6xl space-y-6">
      {/* Top Kiosk Bar */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <ScanLine className="size-5" />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-foreground">
                کیو آر کوڈ اسکینر حاضری
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                طلبہ اور اساتذہ کے شناختی کارڈ اسکین کریں — روزانہ 4 اسکینز (آمد
                1، روانگی 1، آمد 2، روانگی 2)
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {/* Status Indicator */}
          <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
            </span>
            اسکینر فعال ہے
          </span>

          {/* Sound Toggle */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="gap-1.5 text-xs font-medium"
            title={soundEnabled ? "آواز بند کریں" : "آواز آن کریں"}
          >
            {soundEnabled ? (
              <Volume2 className="size-3.5 text-primary" />
            ) : (
              <VolumeX className="size-3.5 text-muted-foreground" />
            )}
            {soundEnabled ? "آواز آن" : "آواز بند"}
          </Button>

          {/* Fullscreen Toggle */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            className="gap-1.5 text-xs font-medium"
          >
            {isFullscreen ? (
              <Minimize2 className="size-3.5" />
            ) : (
              <Maximize2 className="size-3.5" />
            )}
            {isFullscreen ? "چھوٹی اسکرین" : "فل اسکرین"}
          </Button>
        </div>
      </header>

      {/* Hero Section: 2 Columns (Scanner Terminal + Big Identity Showcase) */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Column (5 Cols): Scanner Input Terminal */}
        <section className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-border/70 pb-3">
            <h2 className="text-sm font-bold flex items-center gap-2 text-foreground">
              <QrCode className="size-4 text-primary" />
              اسکینر ٹرمینل
            </h2>
            <span className="text-[11px] font-medium text-muted-foreground">
              USB / Bluetooth Keyboard Scanner
            </span>
          </div>

          {/* Target Mode Switcher */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-muted-foreground">
              اسکین موڈ (کارڈ کی قسم):
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-muted/60 p-1">
              {[
                { id: "auto", label: "خودکار (دونوں)" },
                { id: "student", label: "طلبہ کارڈ" },
                { id: "teacher", label: "اساتذہ کارڈ" },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setScanMode(option.id);
                    requestAnimationFrame(() => input.current?.focus());
                  }}
                  className={`rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    scanMode === option.id
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              saveScannedCode(code);
            }}
            className="space-y-4"
          >
            <div className="relative">
              <label
                htmlFor="scan-code"
                className="block text-xs font-semibold text-muted-foreground mb-1.5"
              >
                {scanMode === "teacher"
                  ? "استاد کا کارڈ اسکین کریں یا شناختی کوڈ درج کریں:"
                  : scanMode === "student"
                    ? "طالب علم کا کارڈ اسکین کریں یا شناختی نمبر درج کریں:"
                    : "طالب علم یا استاد کا کارڈ اسکین کریں:"}
              </label>
              <div className="relative">
                <input
                  id="scan-code"
                  ref={input}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  dir="ltr"
                  className="h-16 w-full rounded-xl border-2 border-primary/40 bg-background/80 px-4 pl-12 text-2xl font-mono tracking-wider outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/20"
                  value={code}
                  readOnly={saving || Boolean(failure?.retryTarget)}
                  maxLength={100}
                  onChange={(event) => queueScan(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === "Tab") {
                      event.preventDefault();
                      saveScannedCode(event.currentTarget.value);
                    }
                  }}
                  placeholder={scanPlaceholder}
                />
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                  <ScanLine className="size-6 text-primary animate-pulse" />
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <span className="relative flex size-2.5">
                  <span
                    className={`inline-flex h-full w-full rounded-full ${
                      saving
                        ? "bg-amber-400 animate-ping"
                        : "bg-emerald-500"
                    }`}
                  ></span>
                  <span
                    className={`relative inline-flex size-2.5 rounded-full ${
                      saving ? "bg-amber-500" : "bg-emerald-600"
                    }`}
                  ></span>
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  {saving ? "حاضری محفوظ ہو رہی ہے..." : "خودکار محفوظ فعال ہے"}
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => input.current?.focus()}
                className="gap-1.5 text-xs font-semibold"
              >
                <RefreshCw className="size-3" />
                اسکینر فوکس کریں
              </Button>
            </div>
          </form>

          {/* Daily 4-Step Explanation Pill */}
          <div className="rounded-xl bg-muted/40 p-3.5 border border-border/70 space-y-2 text-xs">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <Clock className="size-3.5 text-primary" />
              روزانہ 4 اوقات کا تسلسل:
            </span>
            <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] font-semibold">
              <span className="rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 p-1 border border-emerald-500/20">
                آمد 1
              </span>
              <span className="rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 p-1 border border-amber-500/20">
                روانگی 1
              </span>
              <span className="rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 p-1 border border-emerald-500/20">
                آمد 2
              </span>
              <span className="rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 p-1 border border-amber-500/20">
                روانگی 2
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
              خودکار موڈ میں <span dir="ltr">TCH-</span> سے شروع ہونے والے کارڈ
              خودبخود اساتذہ اور دیگر کارڈ طلبہ کی حاضری میں درج ہوتے ہیں۔
            </p>
          </div>

          {/* Failure Alert */}
          {failure && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive space-y-2 text-sm"
            >
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="size-4" />
                <span>اسکین ناکام رہا</span>
              </div>
              <p className="text-xs">{failure.message}</p>
              {failure.retryTarget && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={saving}
                  onClick={() => submit(failure.retryTarget)}
                  className="mt-2 text-xs"
                >
                  اسی اسکین کو دوبارہ بھیجیں
                </Button>
              )}
            </div>
          )}
        </section>

        {/* Right Column (7 Cols): THE VERY BIG IDENTITY SHOWCASE */}
        <section className="lg:col-span-7">
          {last ? (
            <div className="overflow-hidden rounded-2xl border-2 border-primary/40 bg-card p-5 sm:p-6 shadow-lg transition-all animate-in fade-in zoom-in-95 duration-200">
              {/* Top Direction Status Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/80">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-extrabold text-white shadow-xs ${
                      last.direction === "entry"
                        ? "bg-emerald-600 dark:bg-emerald-500"
                        : "bg-amber-600 dark:bg-amber-500"
                    }`}
                  >
                    {last.direction === "entry" ? (
                      <LogIn className="size-5" />
                    ) : (
                      <LogOut className="size-5" />
                    )}
                    {last.direction === "entry"
                      ? "داخلہ (ENTRY)"
                      : "خروج (EXIT)"}
                  </span>
                  <span className="rounded-xl bg-muted px-3 py-1.5 text-xs font-bold text-foreground border border-border">
                    اسکین نمبر: {last.sequence}/4
                  </span>
                  <span
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold border ${
                      lastIsTeacher
                        ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20"
                        : "bg-primary/10 text-primary border-primary/20"
                    }`}
                  >
                    {lastIsTeacher ? "استاد کارڈ" : "طالب علم کارڈ"}
                  </span>
                </div>

                <div className="text-left text-xs text-muted-foreground flex items-center gap-2">
                  <Clock className="size-4 text-primary" />
                  <div>
                    <span className="block text-[10px]">وقتِ اسکین</span>
                    <strong
                      className="block text-sm font-mono font-bold text-foreground"
                      dir="ltr"
                    >
                      {time(last.scanned_at, activeTimezone)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Big Photo + Identity Details */}
              <div className="mt-5 flex flex-col sm:flex-row items-center sm:items-start gap-6">
                <div className="relative shrink-0">
                  <div className="relative h-64 w-56 sm:h-72 sm:w-60 lg:h-80 lg:w-68 overflow-hidden rounded-3xl border-4 border-primary/30 bg-muted/60 shadow-xl ring-4 ring-primary/10">
                    {last.photo ? (
                      <img
                        src={getMediaUrl(last.photo)}
                        alt={lastIsTeacher ? last.staff_name : last.student_name}
                        className="h-full w-full object-cover object-top transition-transform duration-300 hover:scale-105"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center bg-gradient-to-b from-primary/10 to-primary/5 text-primary">
                        <User className="size-24 opacity-30" />
                        <span className="absolute bottom-4 text-xs font-semibold text-muted-foreground">
                          تصویر دستیاب نہیں ہے
                        </span>
                      </div>
                    )}
                    <div className="absolute top-3 right-3 rounded-full bg-background/90 px-3 py-1 text-xs font-extrabold text-foreground backdrop-blur-md shadow-xs border border-border/80">
                      {lastIsTeacher
                        ? last.specialization || "استاد"
                        : last.class_name || "جماعت"}
                    </div>
                  </div>
                </div>

                {/* Identity Information */}
                <div className="flex-1 space-y-4 text-right w-full min-w-0">
                  <div>
                    <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                      {lastIsTeacher
                        ? "استاد کی تصدیق"
                        : "طالب علم کی تصدیق"}
                    </span>
                    <h2 className="mt-0.5 text-2xl sm:text-3xl font-black text-foreground truncate">
                      {lastIsTeacher ? last.staff_name : last.student_name}
                    </h2>
                    {!lastIsTeacher && last.guardian_name && (
                      <p className="mt-1 text-sm text-muted-foreground font-medium">
                        ولدیت / سرپرست:{" "}
                        <strong className="text-foreground">
                          {last.guardian_name}
                        </strong>
                      </p>
                    )}
                    {lastIsTeacher && last.religious_education && (
                      <p className="mt-1 text-sm text-muted-foreground font-medium">
                        تعلیمی قابلیت:{" "}
                        <strong className="text-foreground">
                          {last.religious_education}
                        </strong>
                      </p>
                    )}
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-border bg-muted/40 p-3">
                      <span className="block text-[11px] text-muted-foreground font-medium">
                        {lastIsTeacher ? "شناختی کوڈ" : "رجسٹریشن نمبر"}
                      </span>
                      <strong
                        className="block text-base font-mono font-bold text-foreground mt-0.5"
                        dir="ltr"
                      >
                        {lastIsTeacher ? last.staff_id : last.student_id}
                      </strong>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/40 p-3">
                      <span className="block text-[11px] text-muted-foreground font-medium">
                        {lastIsTeacher ? "عصری تعلیم" : "جماعت"}
                      </span>
                      <strong className="block text-base font-bold text-foreground mt-0.5 truncate">
                        {lastIsTeacher
                          ? last.modern_education || "—"
                          : last.class_name || "—"}
                      </strong>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/40 p-3">
                      <span className="block text-[11px] text-muted-foreground font-medium">
                        {lastIsTeacher ? "اختصاص / مہارت" : "شعبہ"}
                      </span>
                      <strong className="block text-sm font-semibold text-foreground mt-0.5 truncate">
                        {lastIsTeacher
                          ? last.specialization || "تدریس"
                          : last.department_name || "شعبہ تعلیمات"}
                      </strong>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/40 p-3">
                      <span className="block text-[11px] text-muted-foreground font-medium">
                        حیثیتِ حاضری
                      </span>
                      <strong className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1.5">
                        <CheckCircle2 className="size-4 shrink-0" />
                        حاضر (Present)
                      </strong>
                    </div>
                  </div>

                  {/* Clean 4-Slot Movement Progress Pill Bar */}
                  <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-2">
                    <span className="block text-xs font-bold text-muted-foreground">
                      آج کا اسکین تسلسل (Daily Movement Slots):
                    </span>
                    <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center text-xs">
                      {SCAN_SLOTS.map((slot) => {
                        const slotTimestamp =
                          lastDaily?.[slot.key] ||
                          (last.sequence === slot.seq ? last.scanned_at : null);
                        const active = Boolean(slotTimestamp) || last.sequence >= slot.seq;
                        return (
                          <div
                            key={slot.seq}
                            className={`rounded-lg p-2 border transition-all ${
                              active
                                ? slot.isExit
                                  ? "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400"
                                  : "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                                : "bg-muted/40 border-border text-muted-foreground"
                            }`}
                          >
                            <span className="block text-[10px] text-muted-foreground">
                              {slot.seq}/4
                            </span>
                            <strong className="block font-bold">
                              {slot.label}
                            </strong>
                            <span
                              className="block text-[10px] mt-0.5 font-mono"
                              dir="ltr"
                            >
                              {slotTimestamp
                                ? time(slotTimestamp, activeTimezone)
                                : "—"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-card/60 p-10 sm:p-14 text-center min-h-[380px]">
              <div className="relative mb-5 grid size-28 place-items-center rounded-3xl bg-primary/10 text-primary">
                <QrCode className="size-14 animate-pulse" />
                <span className="absolute -top-1 -right-1 flex size-4">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex size-4 rounded-full bg-primary"></span>
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-foreground">
                طالب علم یا استاد کا کارڈ اسکین کریں
              </h3>
              <p className="mt-2 max-w-md text-sm text-muted-foreground leading-relaxed">
                طالب علم یا استاد کا QR کوڈ اسکینر کے سامنے لائیں۔ اسکین ہوتے ہی
                بڑی تصویر، مکمل شناخت اور حاضری کی کیفیت فوری طور پر اسکرین پر
                ظاہر ہو جائے گی۔
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Tabs Section: Scans Feeds & Daily Movement Registers */}
      <section className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {[
              {
                id: "all",
                label: `آج کے تمام اسکینز (${totalCombinedScans})`,
                icon: ScanLine,
              },
              {
                id: "teacher-scans",
                label: `اساتذہ کے اسکینز (${staffHistory.data?.total_scans ?? 0})`,
                icon: GraduationCap,
              },
              {
                id: "student-scans",
                label: `طلبہ کے اسکینز (${studentHistory.data?.total_scans ?? 0})`,
                icon: Users,
              },
              {
                id: "staff-daily",
                label: "اساتذہ روزانہ رجسٹر",
                icon: Layers,
              },
              {
                id: "student-daily",
                label: "طلبہ روزانہ رجسٹر",
                icon: Layers,
              },
            ].map(({ id, label, icon: TabIcon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <TabIcon className="size-4" />
                {label}
              </button>
            ))}
          </div>

          <span
            className="text-xs text-muted-foreground flex items-center gap-1.5"
            dir="ltr"
          >
            <Calendar className="size-3.5 text-primary" />
            {activeDate || ""}
          </span>
        </div>

        {activeTab === "all" ||
        activeTab === "teacher-scans" ||
        activeTab === "student-scans" ? (
          <div>
            {studentHistory.isLoading && staffHistory.isLoading ? (
              <Skeleton className="m-5 h-64" />
            ) : studentHistory.isError && staffHistory.isError ? (
              <div className="p-6 text-center text-destructive">
                تاریخ لوڈ نہیں ہو سکی۔{" "}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    studentHistory.refetch();
                    staffHistory.refetch();
                  }}
                  className="mt-2"
                >
                  دوبارہ کوشش
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground border-b border-border">
                    <tr>
                      <th className="p-3.5">نام</th>
                      <th className="p-3.5">زمرہ</th>
                      <th className="p-3.5">شناخت</th>
                      <th className="p-3.5">جماعت / قابلیت</th>
                      <th className="p-3.5">اسکین نمبر</th>
                      <th className="p-3.5">آمد / روانگی</th>
                      <th className="p-3.5">وقت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {displayedScans.map((scan) => (
                      <tr
                        key={`${scan._kind}-${scan.id}`}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="p-3 font-semibold text-foreground">
                          <div className="flex items-center gap-2.5">
                            <div className="size-9 shrink-0 overflow-hidden rounded-full border border-border bg-muted">
                              {scan.photo ? (
                                <img
                                  src={getMediaUrl(scan.photo)}
                                  alt={scan._name}
                                  className="h-full w-full object-cover object-top"
                                />
                              ) : (
                                <div className="grid h-full w-full place-items-center text-muted-foreground">
                                  <User className="size-4" />
                                </div>
                              )}
                            </div>
                            <span>{scan._name}</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-flex rounded-md px-2 py-0.5 text-xs font-bold border ${
                              scan._kind === "teacher"
                                ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20"
                                : "bg-primary/10 text-primary border-primary/20"
                            }`}
                          >
                            {scan._kind === "teacher" ? "استاد" : "طالب علم"}
                          </span>
                        </td>
                        <td className="p-3 font-mono font-medium" dir="ltr">
                          {scan._code}
                        </td>
                        <td className="p-3">{scan._meta}</td>
                        <td className="p-3">
                          <span className="rounded-md bg-muted px-2 py-1 text-xs font-semibold">
                            {scan.sequence}/4
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                              scan.direction === "entry"
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                            }`}
                          >
                            {scan.direction === "entry" ? (
                              <LogIn className="size-3.5" />
                            ) : (
                              <LogOut className="size-3.5" />
                            )}
                            {scan.direction === "entry" ? "داخلہ" : "خروج"}
                          </span>
                        </td>
                        <td
                          className="p-3 font-mono text-xs text-muted-foreground"
                          dir="ltr"
                        >
                          {time(scan.scanned_at, activeTimezone)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!displayedScans.length && (
                  <p className="p-10 text-center text-muted-foreground text-sm">
                    آج ابھی تک کوئی اسکین ریکارڈ نہیں ہوا۔
                  </p>
                )}
                <div className="p-4 border-t border-border/60 bg-muted/20 text-xs text-muted-foreground flex items-center justify-between">
                  <span>تازہ ترین اسکینز ظاہر کیے جا رہے ہیں۔</span>
                  <span>خودکار ریفریش فعال ہے</span>
                </div>
              </div>
            )}
          </div>
        ) : activeTab === "staff-daily" ? (
          <div>
            {staffDaily.isLoading ? (
              <Skeleton className="m-5 h-40" />
            ) : staffDaily.isError ? (
              <p className="p-5 text-destructive">
                اساتذہ کا روزانہ ریکارڈ لوڈ نہیں ہو سکا۔
              </p>
            ) : (
              <DailyMovementTable
                entityType="staff"
                rows={staffDaily.data?.results || []}
                timezone={staffDaily.data?.timezone || activeTimezone}
              />
            )}
            <div className="flex items-center justify-between border-t border-border p-3 px-5">
              <span className="text-xs text-muted-foreground">
                صفحہ نمبر: {staffDailyPage}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!staffDaily.data?.previous_page}
                  onClick={() => setStaffDailyPage(staffDailyPage - 1)}
                >
                  پچھلا صفحہ
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!staffDaily.data?.next_page}
                  onClick={() => setStaffDailyPage(staffDailyPage + 1)}
                >
                  اگلا صفحہ
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {studentDaily.isLoading ? (
              <Skeleton className="m-5 h-40" />
            ) : studentDaily.isError ? (
              <p className="p-5 text-destructive">
                طلبہ کا روزانہ ریکارڈ لوڈ نہیں ہو سکا۔
              </p>
            ) : (
              <DailyMovementTable
                entityType="student"
                rows={studentDaily.data?.results || []}
                timezone={studentDaily.data?.timezone || activeTimezone}
              />
            )}
            <div className="flex items-center justify-between border-t border-border p-3 px-5">
              <span className="text-xs text-muted-foreground">
                صفحہ نمبر: {studentDailyPage}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!studentDaily.data?.previous_page}
                  onClick={() => setStudentDailyPage(studentDailyPage - 1)}
                >
                  پچھلا صفحہ
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!studentDaily.data?.next_page}
                  onClick={() => setStudentDailyPage(studentDailyPage + 1)}
                >
                  اگلا صفحہ
                </Button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
