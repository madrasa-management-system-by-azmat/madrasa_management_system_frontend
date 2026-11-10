/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  GraduationCap,
  Printer,
  QrCode,
  ScrollText,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import PrintStudentCertificateButton, {
  certificateConfigs,
} from "@/components/dashboard/students/PrintStudentCertificateButton";
import { useAcademicClasses } from "@/hooks/useAcademics";
import { getMadrasaProfile } from "@/lib/api/settings";
import { getAllStudents } from "@/lib/api/students";
import { getMediaUrl } from "@/lib/apiClient";
import { getApiErrorMessage, toast } from "@/lib/toast";

const certificateBaseItems = [
  {
    value: "nazera",
    arabicTitle: "شَهَادَةُ خَتْمِ القُرْآنِ الكَرِيمِ",
    subtitle: "شعبہ ناظرۂ قرآنِ کریم و ختمِ کلامِ پاک کی باقاعدہ تکمیل",
    icon: BookOpen,
    badgeColor: "bg-amber-600/10 text-amber-800 border-amber-300",
  },
  {
    value: "hifz",
    arabicTitle: "شَهَادَةُ حِفْظِ القُرْآنِ الكَرِيمِ",
    subtitle: "شعبہ تحفیظِ قرآنِ کریم کی باوقار سند",
    icon: Award,
    badgeColor: "bg-emerald-600/10 text-emerald-800 border-emerald-300",
  },
  {
    value: "tarjama",
    arabicTitle: "شَهَادَةُ تَرْجَمَةِ القُرْآنِ الكَرِيمِ",
    subtitle: "شعبہ ترجمۂ قرآنِ کریم و فہمِ قرآن کا نصاب",
    icon: BookOpen,
    badgeColor: "bg-blue-600/10 text-blue-800 border-blue-300",
  },
  {
    value: "alimiyyah_first",
    arabicTitle: "شَهَادَةُ العَالِمِيَّةِ الاولى",
    subtitle: "شعبہ درسِ نظامی کے سالِ اول کی باضابطہ تکمیل",
    icon: GraduationCap,
    badgeColor: "bg-teal-600/10 text-teal-800 border-teal-300",
  },
  {
    value: "alimiyyah",
    arabicTitle: "شَهَادَةُ العَالِمِيَّة",
    subtitle: "فِي العُلُومِ الإِسْلَامِيَّةِ وَالعَرَبِيَّة",
    icon: GraduationCap,
    badgeColor: "bg-emerald-600/10 text-emerald-800 border-emerald-300",
  },
  {
    value: "tajweed",
    arabicTitle: "شَهَادَةُ التجويد والقراءة",
    subtitle: "علم القراءۃ والتجوید و کتبِ درسیہ کی باضابطہ تکمیل",
    icon: Sparkles,
    badgeColor: "bg-teal-600/10 text-teal-800 border-teal-300",
  },
];

export default function StudentCertificatesPage() {
  const [gender, setGender] = useState("male");
  const [academicClassId, setAcademicClassId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [certificateType, setCertificateType] = useState("nazera");
  const [students, setStudents] = useState([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [madrasaProfile, setMadrasaProfile] = useState(null);

  const { data: classes = [], isLoading: isLoadingClasses } =
    useAcademicClasses();

  const currentConfig = certificateConfigs[gender] || certificateConfigs.male;
  const student = students.find((item) => String(item.id) === studentId);

  useEffect(() => {
    let mounted = true;
    getMadrasaProfile()
      .then((data) => {
        if (mounted) setMadrasaProfile(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  function loadStudents(classId, selectedGender) {
    if (!classId) {
      setStudents([]);
      setStudentId("");
      return;
    }
    setIsLoadingStudents(true);
    getAllStudents({
      currentClass: classId,
      status: "active",
      gender: selectedGender,
    })
      .then((data) => {
        setStudents(data);
        if (!data.some((s) => String(s.id) === studentId)) {
          setStudentId("");
        }
      })
      .catch((error) =>
        toast.error(
          "طلبہ لوڈ نہیں ہو سکے",
          getApiErrorMessage(error, "عمل مکمل نہیں ہو سکا۔"),
        ),
      )
      .finally(() => setIsLoadingStudents(false));
  }

  function handleGenderChange(nextGender) {
    if (nextGender === gender) return;
    setGender(nextGender);
    setStudentId("");
    if (academicClassId) {
      loadStudents(academicClassId, nextGender);
    }
  }

  function handleClassChange(nextClassId) {
    setAcademicClassId(nextClassId);
    setStudentId("");
    loadStudents(nextClassId, gender);
  }

  const madrasaName =
    madrasaProfile?.name || "جامعہ مظہر العلوم للبنین والبنات";
  const madrasaLocation =
    [madrasaProfile?.address, madrasaProfile?.city].filter(Boolean).join(" ") ||
    "جاگرام شوخدرہ مٹہ سوات";
  const todayFormatted = new Intl.DateTimeFormat("en-CA").format(new Date());

  const primaryColor = /^#[0-9a-f]{6}$/i.test(
    madrasaProfile?.primary_color || "",
  )
    ? madrasaProfile.primary_color
    : "#0f3d2e";
  const sidebarColor = /^#[0-9a-f]{6}$/i.test(
    madrasaProfile?.sidebar_color || "",
  )
    ? madrasaProfile.sidebar_color
    : "#123829";

  return (
    <div dir="rtl" className="mx-auto max-w-7xl space-y-6 lg:space-y-8 pb-10">
      {/* Studio Header */}
      <header className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-900 p-6 sm:p-8 text-white shadow-sm">
        <div className="absolute -top-12 -left-12 size-48 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200 border border-emerald-400/30">
              <ScrollText className="size-3.5" />
              اسٹوڈیو برائے اجراءِ اسناد و شہادات
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              اسناد اور باوقار سرٹیفکیٹس
            </h1>
            <p className="text-sm text-emerald-100/80 max-w-2xl leading-relaxed">
              طلبہ و طالبات کے لیے درسِ نظامی و دورۂ حدیث (عالمیہ)، ناظرۂ قرآنِ
              کریم اور تجوید و قراءت کی تصدیق شدہ اسناد کا انتخاب، لائیو نمونہ
              اور ہائی کوالٹی پرنٹنگ۔
            </p>
          </div>

          {/* Gender Pill Toggle */}
          <div className="inline-flex items-center self-start md:self-center rounded-xl bg-black/30 p-1.5 backdrop-blur-md border border-white/10 shrink-0 shadow-inner">
            <button
              type="button"
              onClick={() => handleGenderChange("female")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                gender === "female"
                  ? "bg-white text-emerald-950 shadow-md ring-1 ring-white/50"
                  : "text-emerald-100/70 hover:text-white"
              }`}
            >
              <Sparkles className="size-3.5 text-rose-500" />
              طالبات (بنات / Female)
            </button>
            <button
              type="button"
              onClick={() => handleGenderChange("male")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                gender === "male"
                  ? "bg-white text-emerald-950 shadow-md ring-1 ring-white/50"
                  : "text-emerald-100/70 hover:text-white"
              }`}
            >
              <Users className="size-3.5 text-emerald-700" />
              طلبہ (بنین / Male)
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio 2-Column Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Side: Controls & Selection (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Step 1: Select Certificate Type */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <h2 className="text-sm font-bold flex items-center gap-2 text-foreground">
                <Award className="size-4 text-primary" />
                مطلوبہ سند کا انتخاب
              </h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                {currentConfig.genderTag}
              </span>
            </div>

            <div className="grid gap-3">
              {certificateBaseItems.map((item) => {
                const isSelected = certificateType === item.value;
                const Icon = item.icon;
                const badgeLabel =
                  item.value === "nazera"
                    ? gender === "female"
                      ? "بنات ناظرہ"
                      : "بنین ناظرہ"
                    : item.value === "hifz"
                      ? gender === "female"
                        ? "بنات حفظ"
                        : "بنین حفظ"
                      : item.value === "tarjama"
                        ? gender === "female"
                          ? "بنات ترجمہ"
                          : "بنین ترجمہ"
                        : item.value === "alimiyyah_first"
                          ? gender === "female"
                            ? "عالمیہ اول بنات"
                            : "عالمیہ اول بنین"
                          : item.value === "alimiyyah"
                            ? gender === "female"
                              ? "عالمیہ بنات"
                              : "عالمیہ بنین"
                            : gender === "female"
                              ? "بنات تجوید"
                              : "بنین تجوید";

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setCertificateType(item.value)}
                    className={`relative w-full text-right p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary/10 ring-2 ring-primary/20 shadow-sm"
                        : "border-border bg-background hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`grid size-10 place-items-center rounded-lg shrink-0 transition-colors ${
                          isSelected
                            ? "bg-primary text-primary-foreground shadow-xs"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <Icon className="size-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3
                            className="font-bold text-base sm:text-lg text-foreground leading-tight"
                            style={{ fontFamily: '"Almarai", serif' }}
                          >
                            {item.arabicTitle}
                          </h3>
                          {isSelected && (
                            <span className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shrink-0">
                              <Check className="size-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                          {item.subtitle}
                        </p>
                        <span className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-md bg-card border border-border text-foreground">
                          {badgeLabel}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Select Student */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
            <div className="border-b border-border/70 pb-3">
              <h2 className="text-sm font-bold flex items-center gap-2 text-foreground">
                <User className="size-4 text-primary" />
                {gender === "female" ? "طالبہ کا انتخاب" : "طالب علم کا انتخاب"}
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                پہلے جماعت منتخب کریں، پھر متعلقہ{" "}
                {gender === "female" ? "طالبہ" : "طالب علم"} کا نام چنیں۔
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  جماعت / کلاس
                </label>
                <select
                  value={academicClassId}
                  onChange={(event) => handleClassChange(event.target.value)}
                  disabled={isLoadingClasses}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-right text-sm outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="">جماعت منتخب کریں</option>
                  {classes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} — {item.department_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  {gender === "female"
                    ? "طالبہ کا نام و رجسٹریشن"
                    : "طالب علم کا نام و رجسٹریشن"}
                </label>
                <select
                  value={studentId}
                  onChange={(event) => setStudentId(event.target.value)}
                  disabled={!academicClassId || isLoadingStudents}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-right text-sm outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="">
                    {isLoadingStudents
                      ? "طلبہ لوڈ ہو رہے ہیں..."
                      : !academicClassId
                        ? "پہلے اوپر جماعت منتخب کریں"
                        : students.length === 0
                          ? `اس جماعت میں کوئی ${gender === "female" ? "طالبہ" : "طالب علم"} نہیں ملا`
                          : `${gender === "female" ? "طالبہ" : "طالب علم"} منتخب کریں (${students.length})`}
                  </option>
                  {students.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.full_name} — ولدیت: {item.guardian_name || "—"} (
                      {item.registration_number})
                    </option>
                  ))}
                </select>
              </div>

              {/* Selected Student Card */}
              {student ? (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    {student.photo ? (
                      <img
                        src={getMediaUrl(student.photo)}
                        alt={student.full_name}
                        className="size-12 rounded-full object-cover border-2 border-primary/40 shadow-xs"
                      />
                    ) : (
                      <div className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary border border-primary/30 font-bold text-base">
                        {student.full_name?.charAt(0) || "ط"}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-foreground text-sm truncate">
                          {student.full_name}
                        </h4>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-primary text-primary-foreground">
                          {student.registration_number}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {currentConfig.guardianRel}:{" "}
                        <b className="text-foreground">
                          {student.guardian_name || "—"}
                        </b>
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        پتہ:{" "}
                        {student.current_address ||
                          student.permanent_address ||
                          "سوات"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  طالب علم کا انتخاب کرنے پر ان کی مکمل تفصیلات اور سند کی
                  معلومات یہاں خودکار ظاہر ہوں گی۔
                </div>
              )}
            </div>
          </div>

          {/* Action Card: Print Button CTA */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">
                حالتِ اجراء:
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  student
                    ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/30"
                    : "bg-amber-500/10 text-amber-700 border border-amber-500/30"
                }`}
              >
                {student ? "پرنٹ کے لیے تیار" : "طالب علم منتخب نہیں"}
              </span>
            </div>

            <div className="pt-1">
              <PrintStudentCertificateButton
                student={student}
                certificateType={certificateType}
                gender={gender}
              />
            </div>
            <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
              نوٹ: پرنٹ کے وقت براؤزر میں Print Dialog پر <b>A4 Landscape</b>{" "}
              اور <b>Background graphics</b> آن رکھیں۔
            </p>
          </div>
        </div>

        {/* Right Side: Interactive Certificate Preview Board (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ScrollText className="size-4 text-primary" />
              <h2 className="text-base font-bold text-foreground">
                سند کا اصلی پرنٹ نمونہ (Live Certificate Mockup)
              </h2>
            </div>
            <span className="text-xs bg-muted text-muted-foreground px-2.5 py-1 rounded-md border border-border font-medium">
              A4 Landscape Replica
            </span>
          </div>

          {/* Miniature Physical Certificate Canvas */}
          <div className="relative rounded-2xl border border-[#c59837] bg-transparent p-6 sm:p-8 text-foreground shadow-sm overflow-hidden">
            {/* Simple Elegant Framing Lines */}
            <div
              className="absolute inset-1.5 border-2 pointer-events-none rounded-xl"
              style={{ borderColor: primaryColor }}
            />
            <div className="absolute inset-2.5 border border-[#c59837] pointer-events-none rounded-lg" />
            <div
              className="absolute inset-3 border border-dashed pointer-events-none rounded-md"
              style={{ borderColor: primaryColor, opacity: 0.45 }}
            />

            {/* Corner Decorative Brackets */}
            <div className="absolute top-3 right-3 size-4 border-t-2 border-r-2 border-[#c59837] pointer-events-none" />
            <div className="absolute top-3 left-3 size-4 border-t-2 border-l-2 border-[#c59837] pointer-events-none" />
            <div className="absolute bottom-3 right-3 size-4 border-b-2 border-r-2 border-[#c59837] pointer-events-none" />
            <div className="absolute bottom-3 left-3 size-4 border-b-2 border-l-2 border-[#c59837] pointer-events-none" />

            {/* Prominent Madrasa Logo Watermark in Background */}
            {madrasaProfile?.logo ? (
              <img
                src={getMediaUrl(madrasaProfile.logo)}
                alt=""
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 sm:w-80 h-64 sm:h-80 object-contain opacity-15 pointer-events-none z-0 saturate-125"
              />
            ) : (
              <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-8xl sm:text-9xl pointer-events-none select-none z-0 opacity-10"
                style={{ color: primaryColor }}
              >
                ❖
              </div>
            )}

            {/* Certificate Content (relative z-10 for crisp legibility over watermark) */}
            <div className="relative z-10 space-y-2">
              {/* Certificate Header */}
              <div className="relative text-center space-y-1.5 pb-2">
                <div
                  className="flex items-center justify-between text-[10px] border-b border-[#c59837]/40 pb-1 font-['Almarai',serif]"
                  style={{ color: primaryColor }}
                >
                  <span>رابطہ: {madrasaProfile?.phone || "0345-5738298"}</span>
                  <span className="font-bold">
                    Reg No: 50721/15441-DGRE/MOFEPT
                  </span>
                  <span>{madrasaLocation}</span>
                </div>

                <h3
                  className="text-lg sm:text-2xl font-black tracking-wide pt-1"
                  style={{
                    fontFamily: '"Almarai", serif',
                    color: primaryColor,
                  }}
                >
                  {madrasaName}
                </h3>

                <div className="py-1">
                  <span
                    className="inline-block text-xs sm:text-sm font-bold border-y border-[#c59837]/50 px-4 py-0.5"
                    style={{
                      fontFamily: '"Almarai", serif',
                      color: primaryColor,
                    }}
                  >
                    بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ
                  </span>
                </div>

                {/* Title Section */}
                <div className="pt-1">
                  {certificateType === "tarjama" && (
                    <div>
                      <h2
                        className="text-xl sm:text-3xl font-extrabold text-red-700"
                        style={{ fontFamily: '"Almarai", serif' }}
                      >
                        شَهَادَةُ تَرْجَمَةِ القُرْآنِ الكَرِيمِ
                      </h2>
                      <p
                        className="text-xs sm:text-sm font-bold text-amber-900 mt-0.5"
                        style={{ fontFamily: '"Almarai", serif' }}
                      >
                        ({gender === "female" ? "بنات ترجمہ" : "بنین ترجمہ"})
                      </p>
                    </div>
                  )}

                  {certificateType === "alimiyyah_first" && (
                    <div>
                      <h2
                        className="text-xl sm:text-3xl font-extrabold text-red-700"
                        style={{ fontFamily: '"Almarai", serif' }}
                      >
                        شَهَادَةُ العَالِمِيَّةِ الاولى
                      </h2>
                      <p
                        className="text-xs sm:text-sm font-bold mt-0.5"
                        style={{
                          fontFamily: '"Almarai", serif',
                          color: primaryColor,
                        }}
                      >
                        فِي العُلُومِ الإِسْلَامِيَّةِ وَالعَرَبِيَّة (
                        {gender === "female"
                          ? "عالمیہ اول بنات"
                          : "عالمیہ اول بنین"}
                        )
                      </p>
                    </div>
                  )}

                  {certificateType === "alimiyyah" && (
                    <div>
                      <h2
                        className="text-xl sm:text-3xl font-extrabold text-red-700"
                        style={{ fontFamily: '"Almarai", serif' }}
                      >
                        شَهَادَةُ العَالِمِيَّة
                      </h2>
                      <p
                        className="text-xs sm:text-sm font-bold mt-0.5"
                        style={{
                          fontFamily: '"Almarai", serif',
                          color: primaryColor,
                        }}
                      >
                        فِي العُلُومِ الإِسْلَامِيَّةِ وَالعَرَبِيَّة (
                        {gender === "female" ? "عالمیہ بنات" : "عالمیہ بنین"})
                      </p>
                    </div>
                  )}

                  {certificateType === "nazera" && (
                    <div>
                      <h2
                        className="text-xl sm:text-3xl font-extrabold text-red-700"
                        style={{ fontFamily: '"Almarai", serif' }}
                      >
                        شَهَادَةُ خَتْمِ القُرْآنِ الكَرِيمِ
                      </h2>
                      <p
                        className="text-xs sm:text-sm font-bold text-amber-900 mt-0.5"
                        style={{ fontFamily: '"Almarai", serif' }}
                      >
                        ({gender === "female" ? "بنات ناظرہ" : "بنین ناظرہ"})
                      </p>
                    </div>
                  )}

                  {certificateType === "hifz" && (
                    <div>
                      <h2
                        className="text-xl sm:text-3xl font-extrabold text-red-700"
                        style={{ fontFamily: '"Almarai", serif' }}
                      >
                        شَهَادَةُ حِفْظِ القُرْآنِ الكَرِيمِ
                      </h2>
                      <p
                        className="text-xs sm:text-sm font-bold text-amber-900 mt-0.5"
                        style={{ fontFamily: '"Almarai", serif' }}
                      >
                        ({gender === "female" ? "بنات حفظ" : "بنین حفظ"})
                      </p>
                    </div>
                  )}

                  {certificateType === "tajweed" && (
                    <div>
                      <h2
                        className="text-xl sm:text-3xl font-extrabold text-red-700"
                        style={{ fontFamily: '"Almarai", serif' }}
                      >
                        شَهَادَةُ التجويد والقراءة
                      </h2>
                      <p
                        className="text-xs sm:text-sm font-bold text-amber-900 mt-0.5"
                        style={{ fontFamily: '"Almarai", serif' }}
                      >
                        ({gender === "female" ? "بنات تجوید" : "بنین تجوید"})
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Official Arabic Sanad Body */}
              <div
                className="relative text-xs sm:text-sm text-justify leading-loose py-3 text-emerald-950 font-normal [&_b]:font-['Almarai-ExtraBold',serif] [&_b]:font-black [&_b]:text-red-700 [&_b]:px-0.5"
                style={{ fontFamily: '"Almarai", serif' }}
                dangerouslySetInnerHTML={{
                  __html: currentConfig.bodies[certificateType](
                    student || {
                      full_name:
                        gender === "female" ? "اقراء عمر" : "محمد عاصم",
                      guardian_name:
                        gender === "female" ? "عمر زاده" : "محمد قاسم",
                      registration_number: "M2-ST-0001",
                      class_name: "شعبہ اسناد",
                      current_address: "شلتالوں ڈھیری مٹہ سوات",
                    },
                    madrasaProfile,
                  ),
                }}
              />

              {/* Curriculum Books (For Tajweed only) */}
              {certificateType === "tajweed" && (
                <div className="relative py-2 text-center border-t border-b border-dashed border-[#c59837]/50 space-y-1 my-2">
                  <p
                    className="text-xs font-bold text-emerald-900"
                    style={{ fontFamily: '"Almarai", serif' }}
                  >
                    الكتب الدرسية التى{" "}
                    {gender === "female" ? "قراءتها" : "قرأها"} فى علم القراءة
                    والتجويد -
                  </p>
                  <div
                    className="flex flex-wrap items-center justify-center gap-6 text-sm font-extrabold text-red-800"
                    style={{
                      fontFamily: '"Almarai-ExtraBold", "Almarai", serif',
                    }}
                  >
                    {currentConfig.curriculumBooks.map((book) => (
                      <span key={book}>{book}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Authentic Metadata Strip (Dotted borderless style) */}
              <div
                className="relative flex flex-wrap items-center justify-around py-2 my-2 border-t border-b border-dashed border-[#c59837]/60 text-[11px] sm:text-xs [&_b]:font-['Almarai-ExtraBold',serif] [&_b]:font-black"
                style={{ fontFamily: '"Almarai", serif' }}
              >
                <div>
                  <span
                    className="font-semibold"
                    style={{ color: primaryColor }}
                  >
                    رقم الشهادة:
                  </span>{" "}
                  <b
                    className="font-mono font-bold"
                    dir="ltr"
                    style={{ color: primaryColor }}
                  >
                    {certificateType === "hifz"
                      ? "HFZ-2026-000001"
                      : certificateType === "tarjama"
                        ? "TRJ-2026-000001"
                        : certificateType === "alimiyyah_first"
                          ? "ALM1-2026-000001"
                          : certificateType === "alimiyyah"
                            ? "ALM-2026-000001"
                            : certificateType === "nazera"
                              ? "NAZ-2026-000001"
                              : "TJW-2026-000001"}
                  </b>
                </div>
                <div>
                  <span
                    className="font-semibold"
                    style={{ color: primaryColor }}
                  >
                    الدرجات:
                  </span>{" "}
                  <b className="font-bold" style={{ color: primaryColor }}>
                    {certificateType === "alimiyyah_first"
                      ? "جيد جدا (العالمية الاولى)"
                      : certificateType === "alimiyyah"
                        ? "ممتاز (العالمية)"
                        : certificateType === "tajweed"
                          ? "۵۵۰ (ممتاز)"
                          : "۱۰۰ (ممتاز)"}
                  </b>
                </div>
                <div>
                  <span
                    className="font-semibold"
                    style={{ color: primaryColor }}
                  >
                    تاريخ الاصدار:
                  </span>{" "}
                  <b
                    className="font-mono font-bold"
                    dir="ltr"
                    style={{ color: primaryColor }}
                  >
                    {todayFormatted}
                  </b>
                </div>
                <div>
                  <span
                    className="font-semibold"
                    style={{ color: primaryColor }}
                  >
                    الرقم التسجيلي:
                  </span>{" "}
                  <b
                    className="font-mono font-bold"
                    dir="ltr"
                    style={{ color: primaryColor }}
                  >
                    {student?.registration_number || "M2-ST-0001"}
                  </b>
                </div>
              </div>

              {/* Security Verification & QR Strip */}
              <div className="relative flex items-center justify-between gap-4 py-2 my-1 px-4 rounded-lg bg-transparent border border-[#c59837]/30">
                <div className="flex items-center gap-2.5">
                  <div className="grid size-9 place-items-center rounded-md bg-white border border-[#c59837]/40 shadow-xs">
                    <QrCode className="size-6" style={{ color: "#000000" }} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="text-[9px] font-mono font-bold text-white px-1.5 py-0.2 rounded"
                        style={{ backgroundColor: primaryColor }}
                      >
                        SECURITY QR
                      </span>
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: primaryColor }}
                      >
                        تصدیقِ سند و اصلیت
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      آن لائن تصدیق کے لیے کیو آر کوڈ اسکین کریں
                    </p>
                  </div>
                </div>

                <div
                  className="text-xs font-bold text-center"
                  style={{
                    fontFamily: '"Almarai", serif',
                    color: primaryColor,
                  }}
                >
                  {currentConfig.dua}
                </div>
              </div>

              {/* Signatures Row */}
              <div
                className="relative pt-6 pb-2 text-xs font-bold"
                style={{ fontFamily: '"Almarai", serif', color: primaryColor }}
              >
                {certificateType === "alimiyyah" ||
                certificateType === "alimiyyah_first" ? (
                  <div className="grid grid-cols-2 gap-8 text-center">
                    <div>
                      <div
                        className="w-3/4 mx-auto border-b mb-1.5"
                        style={{ borderColor: primaryColor }}
                      />
                      <p>توقيعات الاساتذة</p>
                    </div>
                    <div>
                      <div
                        className="w-3/4 mx-auto border-b mb-1.5"
                        style={{ borderColor: primaryColor }}
                      />
                      <p>توقيع رئيس المدرسة وختمه</p>
                    </div>
                  </div>
                ) : certificateType === "tajweed" ? (
                  <div className="grid grid-cols-4 gap-2 text-center text-[10px] sm:text-xs">
                    <div>
                      <div
                        className="w-3/4 mx-auto border-b mb-1.5"
                        style={{ borderColor: primaryColor }}
                      />
                      <p>توقيع المدرس</p>
                    </div>
                    <div>
                      <div
                        className="w-3/4 mx-auto border-b mb-1.5"
                        style={{ borderColor: primaryColor }}
                      />
                      <p>توقيع رئيس المدرسين</p>
                    </div>
                    <div>
                      <div
                        className="w-3/4 mx-auto border-b mb-1.5"
                        style={{ borderColor: primaryColor }}
                      />
                      <p>توقيع المدير</p>
                    </div>
                    <div>
                      <div
                        className="w-3/4 mx-auto border-b mb-1.5"
                        style={{ borderColor: primaryColor }}
                      />
                      <p>ختم الجامعة</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div
                        className="w-3/4 mx-auto border-b mb-1.5"
                        style={{ borderColor: primaryColor }}
                      />
                      <p>ختم المدرسة</p>
                    </div>
                    <div>
                      <div
                        className="w-3/4 mx-auto border-b mb-1.5"
                        style={{ borderColor: primaryColor }}
                      />
                      <p>توقيع الاستاذ</p>
                    </div>
                    <div>
                      <div
                        className="w-3/4 mx-auto border-b mb-1.5"
                        style={{ borderColor: primaryColor }}
                      />
                      <p>توقيع المدير</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
