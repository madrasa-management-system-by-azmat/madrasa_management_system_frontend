/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  QrCode,
  RefreshCw,
  ScanLine,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthContext } from "@/context/AuthContext";
import apiClient, { getMediaUrl } from "@/lib/apiClient";
import { getApiErrorMessage, toast } from "@/lib/toast";
import DailyMovementTable from "@/components/dashboard/attendance/DailyMovementTable";
import { useDailyStudentAttendance } from "@/hooks/useAttendance";

const time = (value, zone) =>
  new Intl.DateTimeFormat("en-PK", {
    timeZone: zone || "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(new Date(value));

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

export default function AttendanceScannerPage() {
  const { user, hasPermission } = useAuthContext();
  const allowed =
    hasPermission("attendance.manage") && user?.role !== "guardian";

  const input = useRef(null);
  const busy = useRef(false);
  const scanTimer = useRef(null);
  const unresolvedScan = useRef(null);

  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [last, setLast] = useState(null);
  const [failure, setFailure] = useState(null);
  const [dailyPage, setDailyPage] = useState(1);
  const [lastDaily, setLastDaily] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState("scans"); // "scans" | "daily"

  const client = useQueryClient();

  const history = useQuery({
    queryKey: ["scanner-history", user?.madrasa_id, user?.id],
    queryFn: async () =>
      (await apiClient.get("student-attendance/scanner/")).data,
    enabled: allowed,
    refetchInterval: 12000,
  });

  const daily = useDailyStudentAttendance(
    {
      date_from: history.data?.date,
      date_to: history.data?.date,
      page: dailyPage,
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

  function saveScannedCode(value) {
    window.clearTimeout(scanTimer.current);
    if (!allowed || !value.trim() || busy.current || unresolvedScan.current)
      return;
    submit({ student_id: value.trim(), request_id: crypto.randomUUID() });
  }

  async function submit(payload) {
    window.clearTimeout(scanTimer.current);
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setFailure(null);
    try {
      const { data } = await apiClient.post(
        "student-attendance/scanner/",
        payload,
      );
      setLast(data.scan);
      setLastDaily(data.daily);
      unresolvedScan.current = null;
      setCode("");

      if (soundEnabled) {
        playBeep("success");
      }

      toast.success(
        data.replayed ? "اسکین پہلے ہی محفوظ ہے" : "حاضری درج ہو گئی",
        `${data.scan.student_name} — ${data.scan.direction === "entry" ? "داخلہ" : "خروج"} (${data.scan.sequence}/4)`,
      );

      client.invalidateQueries({ queryKey: ["scanner-history"] });
      client.invalidateQueries({ queryKey: ["student-attendance"] });
      client.invalidateQueries({ queryKey: ["student-attendance-daily"] });
    } catch (error) {
      if (soundEnabled) {
        playBeep("error");
      }
      const retryable = !error.response || error.response.status >= 500;
      unresolvedScan.current = retryable ? payload : null;
      const message = getApiErrorMessage(error, "اسکین محفوظ نہیں ہو سکا۔");
      setFailure({ message, payload: retryable ? payload : null });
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
                طالب علم کے کارڈ کا QR کوڈ اسکین کریں — روزانہ 4 اسکینز (آمد 1، روانگی 1، آمد 2، روانگی 2)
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

      {/* Hero Section: 2 Columns (Scanner Terminal + Big Student Picture Showcase) */}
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

          <form
            onSubmit={(event) => {
              event.preventDefault();
              saveScannedCode(code);
            }}
            className="space-y-4"
          >
            <div className="relative">
              <label htmlFor="scan-code" className="block text-xs font-semibold text-muted-foreground mb-1.5">
                طالب علم کا کارڈ اسکین کریں یا شناختی نمبر درج کریں:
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
                  readOnly={saving || Boolean(failure?.payload)}
                  maxLength={100}
                  onChange={(event) => queueScan(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === "Tab") {
                      event.preventDefault();
                      saveScannedCode(event.currentTarget.value);
                    }
                  }}
                  placeholder="M2-ST-0001"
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
              اسکین مکمل ہونے کے 0.5 سیکنڈ بعد حاضری خود بخود محفوظ ہو جاتی ہے۔ غلطی سے دوہرے اسکین کو روکنے کے لیے 10 سیکنڈ کا وقفہ رکھا گیا ہے۔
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
              {failure.payload && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={saving}
                  onClick={() => submit(failure.payload)}
                  className="mt-2 text-xs"
                >
                  اسی اسکین کو دوبارہ بھیجیں
                </Button>
              )}
            </div>
          )}
        </section>

        {/* Right Column (7 Cols): THE VERY BIG STUDENT PICTURE & IDENTITY CARD */}
        <section className="lg:col-span-7">
          {last ? (
            <div className="overflow-hidden rounded-2xl border-2 border-primary/40 bg-card p-5 sm:p-6 shadow-lg transition-all animate-in fade-in zoom-in-95 duration-200">
              {/* Top Direction Status Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/80">
                <div className="flex items-center gap-2.5">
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
                    {last.direction === "entry" ? "داخلہ (ENTRY)" : "خروج (EXIT)"}
                  </span>
                  <span className="rounded-xl bg-muted px-3 py-1.5 text-xs font-bold text-foreground border border-border">
                    اسکین نمبر: {last.sequence}/4
                  </span>
                </div>

                <div className="text-left text-xs text-muted-foreground flex items-center gap-2">
                  <Clock className="size-4 text-primary" />
                  <div>
                    <span className="block text-[10px]">وقتِ اسکین</span>
                    <strong className="block text-sm font-mono font-bold text-foreground" dir="ltr">
                      {time(last.scanned_at, history.data?.timezone)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Big Student Photo + Identity Details */}
              <div className="mt-5 flex flex-col sm:flex-row items-center sm:items-start gap-6">
                {/* VERY BIG STUDENT PHOTO */}
                <div className="relative shrink-0">
                  <div className="relative h-64 w-56 sm:h-72 sm:w-60 lg:h-80 lg:w-68 overflow-hidden rounded-3xl border-4 border-primary/30 bg-muted/60 shadow-xl ring-4 ring-primary/10">
                    {last.photo ? (
                      <img
                        src={getMediaUrl(last.photo)}
                        alt={last.student_name}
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
                      {last.class_name || "جماعت"}
                    </div>
                  </div>
                </div>

                {/* Identity Information */}
                <div className="flex-1 space-y-4 text-right w-full min-w-0">
                  <div>
                    <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                      طالب علم کی تصدیق
                    </span>
                    <h2 className="mt-0.5 text-2xl sm:text-3xl font-black text-foreground truncate">
                      {last.student_name}
                    </h2>
                    {last.guardian_name && (
                      <p className="mt-1 text-sm text-muted-foreground font-medium">
                        ولدیت / سرپرست:{" "}
                        <strong className="text-foreground">{last.guardian_name}</strong>
                      </p>
                    )}
                  </div>

                  {/* Clean Student Details Grid (No Cutoff) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-border bg-muted/40 p-3">
                      <span className="block text-[11px] text-muted-foreground font-medium">
                        رجسٹریشن نمبر
                      </span>
                      <strong className="block text-base font-mono font-bold text-foreground mt-0.5" dir="ltr">
                        {last.student_id}
                      </strong>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/40 p-3">
                      <span className="block text-[11px] text-muted-foreground font-medium">
                        جماعت
                      </span>
                      <strong className="block text-base font-bold text-foreground mt-0.5 truncate">
                        {last.class_name || "—"}
                      </strong>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/40 p-3">
                      <span className="block text-[11px] text-muted-foreground font-medium">
                        شعبہ
                      </span>
                      <strong className="block text-sm font-semibold text-foreground mt-0.5 truncate">
                        {last.department_name || "شعبہ تعلیمات"}
                      </strong>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/40 p-3">
                      <span className="block text-[11px] text-muted-foreground font-medium">
                        حیثیتِ حاضری
                      </span>
                      <strong className="block text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1.5">
                        <CheckCircle2 className="size-4 shrink-0" />
                        حاضر (Present)
                      </strong>
                    </div>
                  </div>

                  {/* Clean 4-Slot Movement Progress Pill Bar (Replaces the wide cutoff table) */}
                  <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-2">
                    <span className="block text-xs font-bold text-muted-foreground">
                      آج کا اسکین تسلسل (Daily Movement Slots):
                    </span>
                    <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center text-xs">
                      <div
                        className={`rounded-lg p-2 border transition-all ${
                          last.sequence >= 1
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                            : "bg-muted/40 border-border text-muted-foreground"
                        }`}
                      >
                        <span className="block text-[10px] text-muted-foreground">1/4</span>
                        <strong className="block font-bold">آمد 1</strong>
                        <span className="block text-[10px] mt-0.5 font-mono" dir="ltr">
                          {last.sequence >= 1 ? time(last.scanned_at, history.data?.timezone) : "—"}
                        </span>
                      </div>

                      <div
                        className={`rounded-lg p-2 border transition-all ${
                          last.sequence >= 2
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400"
                            : "bg-muted/40 border-border text-muted-foreground"
                        }`}
                      >
                        <span className="block text-[10px] text-muted-foreground">2/4</span>
                        <strong className="block font-bold">روانگی 1</strong>
                        <span className="block text-[10px] mt-0.5 font-mono" dir="ltr">
                          {last.sequence >= 2 ? time(last.scanned_at, history.data?.timezone) : "—"}
                        </span>
                      </div>

                      <div
                        className={`rounded-lg p-2 border transition-all ${
                          last.sequence >= 3
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                            : "bg-muted/40 border-border text-muted-foreground"
                        }`}
                      >
                        <span className="block text-[10px] text-muted-foreground">3/4</span>
                        <strong className="block font-bold">آمد 2</strong>
                        <span className="block text-[10px] mt-0.5 font-mono" dir="ltr">
                          {last.sequence >= 3 ? time(last.scanned_at, history.data?.timezone) : "—"}
                        </span>
                      </div>

                      <div
                        className={`rounded-lg p-2 border transition-all ${
                          last.sequence >= 4
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400"
                            : "bg-muted/40 border-border text-muted-foreground"
                        }`}
                      >
                        <span className="block text-[10px] text-muted-foreground">4/4</span>
                        <strong className="block font-bold">روانگی 2</strong>
                        <span className="block text-[10px] mt-0.5 font-mono" dir="ltr">
                          {last.sequence >= 4 ? time(last.scanned_at, history.data?.timezone) : "—"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Idle Placeholder (Waiting for Scan) */
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-card/60 p-10 sm:p-14 text-center min-h-[380px]">
              <div className="relative mb-5 grid size-28 place-items-center rounded-3xl bg-primary/10 text-primary">
                <QrCode className="size-14 animate-pulse" />
                <span className="absolute -top-1 -right-1 flex size-4">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex size-4 rounded-full bg-primary"></span>
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-foreground">
                طالب علم کا کارڈ اسکین کریں
              </h3>
              <p className="mt-2 max-w-md text-sm text-muted-foreground leading-relaxed">
                طالب علم کا QR کوڈ اسکینر کے سامنے لائیں۔ اسکین ہوتے ہی طالب علم کی بڑی تصویر، مکمل شناخت اور حاضری کی کیفیت فوری طور پر اسکرین پر ظاہر ہو جائے گی۔
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Tabs Section: Today's Scans Feed vs Full Daily Movement Table */}
      <section className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-border p-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("scans")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                activeTab === "scans"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <ScanLine className="size-4" />
              آج کے اسکینز ({history.data?.total_scans ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("daily")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                activeTab === "daily"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Layers className="size-4" />
              مکمل روزانہ رجسٹر
            </button>
          </div>

          <span className="text-xs text-muted-foreground flex items-center gap-1.5" dir="ltr">
            <Calendar className="size-3.5 text-primary" />
            {history.data?.date || ""}
          </span>
        </div>

        {activeTab === "scans" ? (
          <div>
            {history.isLoading ? (
              <Skeleton className="m-5 h-64" />
            ) : history.isError ? (
              <div className="p-6 text-center text-destructive">
                تاریخ لوڈ نہیں ہو سکی۔{" "}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => history.refetch()}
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
                      <th className="p-3.5">طالب علم</th>
                      <th className="p-3.5">شناخت (Reg ID)</th>
                      <th className="p-3.5">جماعت</th>
                      <th className="p-3.5">اسکین نمبر</th>
                      <th className="p-3.5">آمد / روانگی</th>
                      <th className="p-3.5">وقت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {history.data?.results.map((scan) => (
                      <tr key={scan.id} className="hover:bg-muted/30 transition-colors">
                        <td className="p-3 font-semibold text-foreground">
                          <div className="flex items-center gap-2.5">
                            <div className="size-9 shrink-0 overflow-hidden rounded-full border border-border bg-muted">
                              {scan.photo ? (
                                <img
                                  src={getMediaUrl(scan.photo)}
                                  alt={scan.student_name}
                                  className="h-full w-full object-cover object-top"
                                />
                              ) : (
                                <div className="grid h-full w-full place-items-center text-muted-foreground">
                                  <User className="size-4" />
                                </div>
                              )}
                            </div>
                            <span>{scan.student_name}</span>
                          </div>
                        </td>
                        <td className="p-3 font-mono font-medium" dir="ltr">
                          {scan.student_id}
                        </td>
                        <td className="p-3">{scan.class_name || "—"}</td>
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
                        <td className="p-3 font-mono text-xs text-muted-foreground" dir="ltr">
                          {time(scan.scanned_at, history.data?.timezone)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!history.data?.results.length && (
                  <p className="p-10 text-center text-muted-foreground text-sm">
                    آج ابھی تک کوئی اسکین ریکارڈ نہیں ہوا۔
                  </p>
                )}
                <div className="p-4 border-t border-border/60 bg-muted/20 text-xs text-muted-foreground flex items-center justify-between">
                  <span>تازہ ترین 100 اسکینز ظاہر کیے جا رہے ہیں۔</span>
                  <span>خودکار ریفریش فعال ہے</span>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Full Daily Movement Register */
          <div>
            {daily.isLoading ? (
              <Skeleton className="m-5 h-40" />
            ) : daily.isError ? (
              <p className="p-5 text-destructive">روزانہ ریکارڈ لوڈ نہیں ہو سکا۔</p>
            ) : (
              <DailyMovementTable
                rows={daily.data?.results || []}
                timezone={daily.data?.timezone}
              />
            )}
            <div className="flex items-center justify-between border-t border-border p-3 px-5">
              <span className="text-xs text-muted-foreground">
                صفحہ نمبر: {dailyPage}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!daily.data?.previous_page}
                  onClick={() => setDailyPage(dailyPage - 1)}
                >
                  پچھلا صفحہ
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!daily.data?.next_page}
                  onClick={() => setDailyPage(dailyPage + 1)}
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
