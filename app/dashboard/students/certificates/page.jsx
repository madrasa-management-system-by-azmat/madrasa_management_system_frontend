/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Edit3,
  GraduationCap,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  ScrollText,
  Sparkles,
  Trash2,
  User,
  Users,
} from "lucide-react";
import {
  formatCustomBodyHtml,
  printTemplateCertificates,
  renderStudentTemplateBody,
} from "@/components/dashboard/students/PrintStudentCertificateButton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAcademicClasses } from "@/hooks/useAcademics";
import {
  createCertificateTemplate,
  deleteCertificateTemplate,
  getCertificateTemplates,
  updateCertificateTemplate,
} from "@/lib/api/certificates";
import { getMadrasaProfile } from "@/lib/api/settings";
import { getAllStudents } from "@/lib/api/students";
import { getMediaUrl } from "@/lib/apiClient";
import { getApiErrorMessage, toast } from "@/lib/toast";

export default function StudentCertificatesPage() {
  // Certificate Templates State
  const [templates, setTemplates] = useState([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);

  // Template Modal State (Add / Edit)
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null); // null = add, object = edit
  const [templateForm, setTemplateForm] = useState({
    title: "",
    arabic_title: "",
    subtitle: "",
    body_text_male: "",
    body_text_female: "",
    grade: "ممتاز",
    dua: "بارک اللّٰہ فی علمہٖ وعملہٖ فی الدارین",
    signatures: "ختم ادارہ, توقیع الاستاذ, توقیع المدير",
    curriculum_books: "",
  });
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);

  // Delete Confirmation Dialog State
  const [deletingTemplate, setDeletingTemplate] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Print Target & Selection State
  // "single" (one student) or "class" (entire class)
  const [printScope, setPrintScope] = useState("single");
  const [gender, setGender] = useState("male");
  const [academicClassId, setAcademicClassId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [students, setStudents] = useState([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  // Madrasa Profile State
  const [madrasaProfile, setMadrasaProfile] = useState(null);

  const { data: classes = [], isLoading: isLoadingClasses } =
    useAcademicClasses();

  // Load Templates
  function loadTemplates(selectId = null) {
    setIsLoadingTemplates(true);
    getCertificateTemplates()
      .then((data) => {
        setTemplates(data || []);
        if (data && data.length > 0) {
          if (selectId && data.some((t) => t.id === selectId)) {
            setSelectedTemplateId(selectId);
          } else if (
            !selectedTemplateId ||
            !data.some((t) => t.id === selectedTemplateId)
          ) {
            setSelectedTemplateId(data[0].id);
          }
        }
      })
      .catch((err) => {
        toast.error(
          "اسناد لوڈ نہیں ہو سکیں",
          getApiErrorMessage(err, "عمل مکمل نہیں ہو سکا۔"),
        );
      })
      .finally(() => setIsLoadingTemplates(false));
  }

  useEffect(() => {
    let mounted = true;
    getMadrasaProfile()
      .then((data) => {
        if (mounted) setMadrasaProfile(data);
      })
      .catch(() => {});
    getCertificateTemplates()
      .then((data) => {
        if (!mounted) return;
        setTemplates(data || []);
        if (data && data.length > 0) {
          setSelectedTemplateId(data[0].id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoadingTemplates(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Load Students for Selected Class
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
        setStudents(data || []);
        if (data && !data.some((s) => String(s.id) === studentId)) {
          setStudentId(data.length > 0 ? String(data[0].id) : "");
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

  // Active Template
  const activeTemplate =
    templates.find((t) => t.id === selectedTemplateId) || templates[0] || null;

  // Active Student
  const selectedStudent =
    students.find((s) => String(s.id) === studentId) || students[0] || null;

  // Sample student for preview if no student loaded
  const sampleStudent = {
    full_name: gender === "female" ? "اقراء عمر" : "محمد عاصم",
    guardian_name: gender === "female" ? "عمر زاده" : "محمد قاسم",
    registration_number: "M2-ST-0001",
    date_of_birth: "2008-05-14",
    class_name: "شعبہ اسناد",
    current_address: "شلتالوں ڈھیری مٹہ سوات",
    gender: gender,
  };

  const previewStudent =
    printScope === "single"
      ? selectedStudent || sampleStudent
      : selectedStudent || students[0] || sampleStudent;

  // Open Template Modal for Adding
  function handleOpenAddTemplate() {
    setEditingTemplate(null);
    setTemplateForm({
      title: "",
      arabic_title: "",
      subtitle: "",
      body_text_male:
        "الحمد لله رب العالمين والصلاة والسلام على رسوله الكريم اما بعد: فتشهد رئاسة المدرسة {madrasa_name} بان الطالب {student_name} ولد {guardian_name} قد اتم بنجاح دراسة المنهج المقرر عام {year}ء بتقدير {grade} وتوصيه بتقوى الله عز وجل.",
      body_text_female:
        "الحمد لله رب العالمين والصلاة والسلام على رسوله الكريم اما بعد: فتشهد رئاسة المدرسة {madrasa_name} بان الطالبة {student_name} بنت {guardian_name} قد اتمت بنجاح دراسة المنهج المقرر عام {year}ء بتقدير {grade} وتوصيها بتقوى الله عز وجل.",
      grade: "ممتاز",
      dua: "بارک اللّٰہ فی علمہٖ وعملہٖ فی الدارین",
      signatures: "ختم ادارہ, توقیع الاستاذ, توقیع المدير",
      curriculum_books: "",
    });
    setIsTemplateModalOpen(true);
  }

  // Open Template Modal for Editing
  function handleOpenEditTemplate(template, e) {
    if (e) e.stopPropagation();
    setEditingTemplate(template);
    const sigs = Array.isArray(template.signatures)
      ? template.signatures.join(", ")
      : "";
    const books = Array.isArray(template.curriculum_books)
      ? template.curriculum_books.join(", ")
      : "";
    setTemplateForm({
      title: template.title || "",
      arabic_title: template.arabic_title || "",
      subtitle: template.subtitle || "",
      body_text_male: template.body_text_male || "",
      body_text_female: template.body_text_female || "",
      grade: template.grade || "ممتاز",
      dua: template.dua || "بارک اللّٰہ فی علمہٖ وعملہٖ فی الدارین",
      signatures: sigs,
      curriculum_books: books,
    });
    setIsTemplateModalOpen(true);
  }

  // Save Template (Add or Edit)
  async function handleSaveTemplate() {
    if (!templateForm.title.trim()) {
      toast.error("سند کا عنوان درج کریں");
      return;
    }
    if (!templateForm.body_text_male.trim()) {
      toast.error("سند کی عبارت (طلبہ) درج کریں");
      return;
    }

    const payload = {
      title: templateForm.title.trim(),
      arabic_title:
        templateForm.arabic_title.trim() || templateForm.title.trim(),
      subtitle: templateForm.subtitle.trim(),
      body_text_male: templateForm.body_text_male.trim(),
      body_text_female:
        templateForm.body_text_female.trim() ||
        templateForm.body_text_male.trim(),
      grade: templateForm.grade.trim() || "ممتاز",
      dua:
        templateForm.dua.trim() ||
        "بارک اللّٰہ فی علمہٖ وعملہٖ فی الدارین",
      signatures: templateForm.signatures
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      curriculum_books: templateForm.curriculum_books
        .split(",")
        .map((b) => b.trim())
        .filter(Boolean),
    };

    setIsSavingTemplate(true);
    try {
      if (editingTemplate) {
        await updateCertificateTemplate(editingTemplate.id, payload);
        toast.success("سند میں کامیابی سے ترمیم ہو گئی!");
        loadTemplates(editingTemplate.id);
      } else {
        const created = await createCertificateTemplate(payload);
        toast.success("نئی سند کامیابی سے شامل کر دی گئی!");
        loadTemplates(created.id);
      }
      setIsTemplateModalOpen(false);
    } catch (err) {
      toast.error(
        "سند محفوظ نہیں ہو سکی",
        getApiErrorMessage(err, "عمل مکمل نہیں ہو سکا۔"),
      );
    } finally {
      setIsSavingTemplate(false);
    }
  }

  // Delete Template
  async function handleDeleteTemplate() {
    if (!deletingTemplate) return;
    setIsDeleting(true);
    try {
      await deleteCertificateTemplate(deletingTemplate.id);
      toast.success("سند کامیابی سے حذف کر دی گئی!");
      setDeletingTemplate(null);
      loadTemplates();
    } catch (err) {
      toast.error(
        "سند حذف نہیں ہو سکی",
        getApiErrorMessage(err, "عمل مکمل نہیں ہو سکا۔"),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  // Print Action (Single Student or Complete Class)
  async function handlePrintCertificates() {
    if (!activeTemplate) {
      toast.error("پہلے سند منتخب کریں۔");
      return;
    }

    if (printScope === "single") {
      if (!selectedStudent) {
        toast.error("براہِ کرم پہلے طالب علم منتخب کریں۔");
        return;
      }
      setIsPrinting(true);
      try {
        await printTemplateCertificates({
          template: activeTemplate,
          students: [selectedStudent],
          profile: madrasaProfile,
          gender: gender,
        });
      } finally {
        setIsPrinting(false);
      }
    } else {
      // Class-wide print
      if (!academicClassId) {
        toast.error("براہِ کرم پہلے جماعت منتخب کریں۔");
        return;
      }
      if (students.length === 0) {
        toast.error("منتخب جماعت میں کوئی فعال طالب علم موجود نہیں ہے۔");
        return;
      }
      setIsPrinting(true);
      try {
        await printTemplateCertificates({
          template: activeTemplate,
          students: students,
          profile: madrasaProfile,
          gender: gender,
        });
      } finally {
        setIsPrinting(false);
      }
    }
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

  // Render preview body text
  const rawBodyText =
    gender === "female" && activeTemplate?.body_text_female
      ? activeTemplate.body_text_female
      : activeTemplate?.body_text_male || "";
  const renderedPreviewBody = activeTemplate
    ? renderStudentTemplateBody(rawBodyText, previewStudent, madrasaProfile)
    : "";

  const activeSignatures =
    Array.isArray(activeTemplate?.signatures) &&
    activeTemplate.signatures.length > 0
      ? activeTemplate.signatures
      : ["ختم ادارہ", "توقیع الاستاذ", "توقیع المدير"];

  const activeBooks = Array.isArray(activeTemplate?.curriculum_books)
    ? activeTemplate.curriculum_books
    : [];

  return (
    <div dir="rtl" className="mx-auto max-w-7xl space-y-6 lg:space-y-8 pb-10">
      {/* Studio Header */}
      <header className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-900 p-6 sm:p-8 text-white shadow-sm">
        <div className="absolute -top-12 -left-12 size-48 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200 border border-emerald-400/30">
              <ScrollText className="size-3.5" />
              اسٹوڈیو برائے اجراء و نظمِ اسناد
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              اسناد کا انتظام، ترمیم اور پرنٹنگ
            </h1>
            <p className="text-sm text-emerald-100/80 max-w-2xl leading-relaxed">
              کسی بھی سند کے متن و عنوان میں ترمیم کریں، نئی سند شامل کریں، اور
              ایک طالب علم یا پوری کلاس کی تمام اسناد باوقار اسلامی ڈیزائن میں
              پرنٹ کریں۔
            </p>
          </div>

          <Button
            type="button"
            onClick={handleOpenAddTemplate}
            className="self-start md:self-center bg-white text-emerald-950 hover:bg-emerald-50 font-bold gap-2 text-xs shadow-md shrink-0 h-10 px-4"
          >
            <Plus className="size-4" />
            نئی سند شامل کریں (Add Certificate)
          </Button>
        </div>
      </header>

      {/* Main 2-Column Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Side: Templates & Target Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Section 1: Certificate Templates Selection */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <div className="flex items-center gap-2">
                <Award className="size-4 text-primary" />
                <h2 className="text-sm font-bold text-foreground">
                  اسناد کی فہرست (دستیاب اسناد)
                </h2>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                کُل: {templates.length}
              </span>
            </div>

            {isLoadingTemplates ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                اسناد لوڈ ہو رہی ہیں...
              </div>
            ) : templates.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground space-y-2">
                <p>کوئی سند موجود نہیں ہے۔</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleOpenAddTemplate}
                  className="gap-1 text-xs"
                >
                  <Plus className="size-3.5" />
                  پہلی سند شامل کریں
                </Button>
              </div>
            ) : (
              <div className="grid gap-3 max-h-[380px] overflow-y-auto pr-1">
                {templates.map((tpl) => {
                  const isSelected = selectedTemplateId === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      onClick={() => setSelectedTemplateId(tpl.id)}
                      className={`relative w-full text-right p-3.5 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? "border-primary bg-primary/10 ring-2 ring-primary/20 shadow-xs"
                          : "border-border bg-background hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3
                              className="font-bold text-base text-foreground leading-tight truncate"
                              style={{ fontFamily: '"Almarai", serif' }}
                            >
                              {tpl.arabic_title || tpl.title}
                            </h3>
                            {isSelected && (
                              <span className="grid size-4 place-items-center rounded-full bg-primary text-primary-foreground shrink-0">
                                <Check className="size-2.5" />
                              </span>
                            )}
                          </div>
                          {tpl.subtitle && (
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                              {tpl.subtitle}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-card border border-border text-foreground">
                              {tpl.grade || "ممتاز"}
                            </span>
                            {tpl.is_default && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                بنیادی
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Action Buttons: Edit and Delete */}
                        <div className="flex items-center gap-1 shrink-0 pt-0.5">
                          <button
                            type="button"
                            title="سند میں ترمیم کریں"
                            onClick={(e) => handleOpenEditTemplate(tpl, e)}
                            className="p-1.5 rounded-lg border border-border bg-background hover:bg-primary hover:text-white text-muted-foreground transition-all cursor-pointer"
                          >
                            <Edit3 className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            title="سند حذف کریں"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingTemplate(tpl);
                            }}
                            className="p-1.5 rounded-lg border border-border bg-background hover:bg-rose-600 hover:text-white text-muted-foreground transition-all cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 2: Print Scope & Target Selection */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <h2 className="text-sm font-bold flex items-center gap-2 text-foreground">
                <Users className="size-4 text-primary" />
                پرنٹنگ کا ہدف (طلبہ و جماعت)
              </h2>
            </div>

            {/* Scope Pill: Single Student vs Complete Class */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                پرنٹنگ کا دائرہ کار:
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-muted border border-border">
                <button
                  type="button"
                  onClick={() => setPrintScope("single")}
                  className={`flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    printScope === "single"
                      ? "bg-card text-foreground shadow-xs border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <User className="size-3.5 text-primary" />
                  ایک طالب علم (Single)
                </button>
                <button
                  type="button"
                  onClick={() => setPrintScope("class")}
                  className={`flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    printScope === "class"
                      ? "bg-card text-foreground shadow-xs border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Users className="size-3.5 text-primary" />
                  مکمل کلاس (Entire Class)
                </button>
              </div>
            </div>

            {/* Gender Toggle */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                زمرہ:
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-muted border border-border">
                <button
                  type="button"
                  onClick={() => handleGenderChange("male")}
                  className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    gender === "male"
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Users className="size-3.5" />
                  طلبہ (بنین / Male)
                </button>
                <button
                  type="button"
                  onClick={() => handleGenderChange("female")}
                  className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    gender === "female"
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Sparkles className="size-3.5 text-rose-400" />
                  طالبات (بنات / Female)
                </button>
              </div>
            </div>

            {/* Class Selection */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                جماعت / کلاس منتخب کریں *
              </label>
              <select
                value={academicClassId}
                onChange={(e) => handleClassChange(e.target.value)}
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

            {/* Single Student Selection (if Scope is single) */}
            {printScope === "single" && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    {gender === "female" ? "طالبہ کا انتخاب" : "طالب علم کا انتخاب"}
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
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

                {selectedStudent && (
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 space-y-2">
                    <div className="flex items-center gap-3">
                      {selectedStudent.photo ? (
                        <img
                          src={getMediaUrl(selectedStudent.photo)}
                          alt=""
                          className="size-11 rounded-full object-cover border-2 border-primary/40 shadow-xs"
                        />
                      ) : (
                        <div className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary border border-primary/30 font-bold text-sm">
                          {selectedStudent.full_name?.charAt(0) || "ط"}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-foreground text-sm truncate">
                            {selectedStudent.full_name}
                          </h4>
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary text-primary-foreground">
                            {selectedStudent.registration_number}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {gender === "female" ? "بنت" : "ولد"}:{" "}
                          <b className="text-foreground">
                            {selectedStudent.guardian_name || "—"}
                          </b>
                          {" · "}
                          تاریخِ پیدائش:{" "}
                          <b className="text-foreground font-mono" dir="ltr">
                            {selectedStudent.date_of_birth || "—"}
                          </b>
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Complete Class Student Count (if Scope is class) */}
            {printScope === "class" && (
              <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">
                    جماعت میں موجود طلبہ:
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                    {students.length} طلبہ
                  </span>
                </div>
                {students.length > 0 ? (
                  <div className="max-h-28 overflow-y-auto space-y-1 text-xs text-muted-foreground pr-1">
                    {students.slice(0, 8).map((s, idx) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between text-[11px]"
                      >
                        <span>
                          {idx + 1}. {s.full_name}
                        </span>
                        <span className="font-mono text-[10px]">
                          {s.registration_number}
                        </span>
                      </div>
                    ))}
                    {students.length > 8 && (
                      <p className="text-[10px] text-center font-bold text-primary pt-1">
                        + مزید {students.length - 8} طلبہ شامل ہیں
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {academicClassId
                      ? "اس جماعت میں کوئی فعال طالب علم موجود نہیں ہے۔"
                      : "پہلے جماعت منتخب کریں۔"}
                  </p>
                )}
              </div>
            )}

            {/* Action Print Button */}
            <div className="pt-2">
              <Button
                type="button"
                onClick={handlePrintCertificates}
                disabled={
                  isPrinting ||
                  !activeTemplate ||
                  (printScope === "single" && !selectedStudent) ||
                  (printScope === "class" && students.length === 0)
                }
                className="w-full gap-2 font-bold text-sm h-11"
              >
                <Printer className="size-4" />
                {isPrinting
                  ? "اسناد تیار ہو رہی ہیں..."
                  : printScope === "single"
                    ? `سند پرنٹ کریں (${selectedStudent?.full_name || "طالب علم"})`
                    : `مکمل جماعت کی تمام اسناد پرنٹ کریں (${students.length} اسناد)`}
              </Button>
              <p className="text-[11px] text-muted-foreground text-center mt-2 leading-relaxed">
                {printScope === "class"
                  ? "نوٹ: پوری کلاس کی اسناد خودکار طور پر A4 Landscape پر الگ الگ صفحات پر ترتیب کے ساتھ پرنٹ ہوں گی۔"
                  : "نوٹ: براؤزر کے Print Dialog میں A4 Landscape اور Background graphics آن رکھیں۔"}
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Interactive Live Replica (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ScrollText className="size-4 text-primary" />
              <h2 className="text-base font-bold text-foreground">
                سند کا اصلی پرنٹ نمونہ (Live Certificate Mockup)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {activeTemplate && (
                <button
                  type="button"
                  onClick={() => handleOpenEditTemplate(activeTemplate)}
                  className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="size-3" />
                  اس سند کے متن میں ترمیم کریں
                </button>
              )}
              <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-md border border-border font-medium">
                A4 Landscape
              </span>
            </div>
          </div>

          {/* Miniature Physical Certificate Canvas */}
          <div className="relative rounded-2xl border border-[#c59837] bg-card p-6 sm:p-8 text-foreground shadow-sm overflow-hidden">
            <div
              className="absolute inset-1.5 border-2 pointer-events-none rounded-xl"
              style={{ borderColor: primaryColor }}
            />
            <div className="absolute inset-2.5 border border-[#c59837] pointer-events-none rounded-lg" />
            <div
              className="absolute inset-3 border border-dashed pointer-events-none rounded-md"
              style={{ borderColor: primaryColor, opacity: 0.45 }}
            />
            <div className="absolute top-3 right-3 size-4 border-t-2 border-r-2 border-[#c59837] pointer-events-none" />
            <div className="absolute top-3 left-3 size-4 border-t-2 border-l-2 border-[#c59837] pointer-events-none" />
            <div className="absolute bottom-3 right-3 size-4 border-b-2 border-r-2 border-[#c59837] pointer-events-none" />
            <div className="absolute bottom-3 left-3 size-4 border-b-2 border-l-2 border-[#c59837] pointer-events-none" />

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

            <div className="relative z-10 space-y-2">
              <div className="relative text-center space-y-1.5 pb-2">
                <div
                  className="flex items-center justify-between text-[10px] border-b border-[#c59837]/40 pb-1 font-['Almarai',serif]"
                  style={{ color: primaryColor }}
                >
                  <span>رابطہ: {madrasaProfile?.phone || "0345-5738298"}</span>
                  <span className="font-bold">
                    Reg No:{" "}
                    {madrasaProfile?.registration_number ||
                      "50721/15441-DGRE"}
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

                <div className="pt-1">
                  <h2
                    className="text-xl sm:text-3xl font-extrabold text-red-700"
                    style={{ fontFamily: '"Almarai", serif' }}
                  >
                    {activeTemplate?.arabic_title ||
                      activeTemplate?.title ||
                      "شَهَادَةُ تَقْدِيرٍ"}
                  </h2>
                  {activeTemplate?.subtitle && (
                    <p
                      className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-300 mt-0.5"
                      style={{ fontFamily: '"Almarai", serif' }}
                    >
                      {activeTemplate.subtitle}
                    </p>
                  )}
                </div>
              </div>

              {/* Student Cartouche */}
              <div className="text-center py-1">
                <div className="inline-flex items-center gap-3 border-b-2 border-double border-[#c59837] px-6 py-0.5">
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                    {gender === "female" ? "طالبہ:" : "طالب علم:"}
                  </span>
                  <span
                    className="text-base sm:text-lg font-black text-red-700"
                    style={{ fontFamily: '"Almarai-ExtraBold", serif' }}
                  >
                    {previewStudent.full_name}
                  </span>
                  <span className="text-amber-600">|</span>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: primaryColor }}
                  >
                    {gender === "female" ? "بنت" : "ولد"}:{" "}
                    <b>{previewStudent.guardian_name || "—"}</b>
                  </span>
                </div>
              </div>

              {/* Live Rendered Body */}
              <div
                className="relative text-xs sm:text-sm text-justify leading-loose py-3 text-emerald-950 dark:text-emerald-100 font-normal [&_b]:font-['Almarai-ExtraBold',serif] [&_b]:font-black [&_b]:text-red-700 [&_b]:px-0.5"
                style={{ fontFamily: '"Almarai", serif' }}
                dangerouslySetInnerHTML={{
                  __html:
                    formatCustomBodyHtml(renderedPreviewBody) ||
                    "<span class='text-muted-foreground italic text-center block'>سند کی عبارت یہاں ظاہر ہوگی...</span>",
                }}
              />

              {/* Curriculum Books (if present) */}
              {activeBooks.length > 0 && (
                <div className="relative py-2 text-center border-t border-b border-dashed border-[#c59837]/50 space-y-1 my-2">
                  <p
                    className="text-xs font-bold text-emerald-900 dark:text-emerald-200"
                    style={{ fontFamily: '"Almarai", serif' }}
                  >
                    الكتب الدرسية المقررة -
                  </p>
                  <div
                    className="flex flex-wrap items-center justify-center gap-6 text-sm font-extrabold text-red-800"
                    style={{
                      fontFamily: '"Almarai-ExtraBold", "Almarai", serif',
                    }}
                  >
                    {activeBooks.map((book) => (
                      <span key={book}>{book}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata Strip */}
              <div
                className="relative my-3 grid grid-cols-2 sm:grid-cols-[1.45fr_1.15fr_0.9fr_0.9fr_0.9fr] rounded-xl border border-[#c59837] bg-[#fcfaf4]/92 dark:bg-card/90 shadow-2xs overflow-hidden divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-[#c59837]/50 [&_b]:font-['Almarai-ExtraBold',serif] [&_b]:font-extrabold"
                style={{
                  fontFamily: '"Almarai", serif',
                  borderTopWidth: "2.5px",
                  borderTopColor: primaryColor,
                  borderBottomWidth: "2.5px",
                  borderBottomColor: primaryColor,
                }}
              >
                <div className="flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 text-center col-span-2 sm:col-span-1">
                  <span className="text-[10px] font-bold text-[#7d5d23] dark:text-amber-300 whitespace-nowrap">
                    رقم الشهادة
                  </span>
                  <b
                    className="text-[11px] font-extrabold tabular-nums whitespace-nowrap"
                    dir="ltr"
                    style={{ color: primaryColor }}
                  >
                    {activeTemplate?.code
                      ? `${activeTemplate.code.toUpperCase()}-2026-000001`
                      : "CRT-2026-000001"}
                  </b>
                </div>
                <div className="flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 text-center">
                  <span className="text-[10px] font-bold text-[#7d5d23] dark:text-amber-300 whitespace-nowrap">
                    الدرجات / اعزاز
                  </span>
                  <b
                    className="text-xs font-extrabold whitespace-nowrap"
                    style={{ color: primaryColor }}
                  >
                    {activeTemplate?.grade || "ممتاز"}
                  </b>
                </div>
                <div className="flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 text-center">
                  <span className="text-[10px] font-bold text-[#7d5d23] dark:text-amber-300 whitespace-nowrap">
                    تاريخ الميلاد
                  </span>
                  <b
                    className="text-[11px] font-extrabold tabular-nums whitespace-nowrap"
                    dir="ltr"
                    style={{ color: primaryColor }}
                  >
                    {previewStudent.date_of_birth || "—"}
                  </b>
                </div>
                <div className="flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 text-center">
                  <span className="text-[10px] font-bold text-[#7d5d23] dark:text-amber-300 whitespace-nowrap">
                    تاريخ الاصدار
                  </span>
                  <b
                    className="text-[11px] font-extrabold tabular-nums whitespace-nowrap"
                    dir="ltr"
                    style={{ color: primaryColor }}
                  >
                    {todayFormatted}
                  </b>
                </div>
                <div className="flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 text-center">
                  <span className="text-[10px] font-bold text-[#7d5d23] dark:text-amber-300 whitespace-nowrap">
                    الرقم التسجيلي
                  </span>
                  <b
                    className="text-[11px] font-extrabold tabular-nums whitespace-nowrap"
                    dir="ltr"
                    style={{ color: primaryColor }}
                  >
                    {previewStudent.registration_number}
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
                  {activeTemplate?.dua ||
                    "بارک اللّٰہ فی علمہٖ وعملہٖ فی الدارین"}
                </div>
              </div>

              {/* Signatures Row */}
              <div
                className="relative pt-6 pb-2 text-xs font-bold"
                style={{
                  fontFamily: '"Almarai", serif',
                  color: primaryColor,
                }}
              >
                <div
                  className={`grid gap-4 text-center ${
                    activeSignatures.length === 2
                      ? "grid-cols-2 px-12"
                      : activeSignatures.length === 4
                        ? "grid-cols-4"
                        : "grid-cols-3"
                  }`}
                >
                  {activeSignatures.map((sig, idx) => (
                    <div key={idx}>
                      <div
                        className="w-3/4 mx-auto border-b mb-1.5"
                        style={{ borderColor: primaryColor }}
                      />
                      <p>{sig}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: ADD / EDIT CERTIFICATE TEMPLATE DIALOG                            */}
      {/* ========================================================================= */}
      <Dialog
        open={isTemplateModalOpen}
        onOpenChange={setIsTemplateModalOpen}
      >
        <DialogContent className="max-w-4xl lg:max-w-5xl max-h-[92vh] flex flex-col p-0 overflow-hidden rounded-2xl shadow-2xl border-border/80">
          <DialogHeader className="px-6 sm:px-8 py-5 border-b border-border bg-card">
            <DialogTitle className="flex items-center gap-2.5 text-lg sm:text-xl font-bold">
              <Award className="size-6 text-primary" />
              {editingTemplate ? "سند میں ترمیم کریں" : "نئی سند شامل کریں"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground mt-1">
              سند کا عنوان، عربی خطاطی عنوان اور مکمل عبارت ترتیب دیں۔ متغیرات
              جیسے {"{student_name}"}، {"{guardian_name}"} خودکار تبدیل ہوں گے۔
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-6 text-right">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-1.5">
                  سند کا نام (Title) *
                </label>
                <input
                  type="text"
                  value={templateForm.title}
                  onChange={(e) =>
                    setTemplateForm({ ...templateForm, title: e.target.value })
                  }
                  placeholder="مثال: سندِ حفظِ قرآنِ کریم"
                  className="h-11 w-full rounded-xl border border-input bg-background px-4 text-right text-sm outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-foreground mb-1.5">
                  عربی خطاطی عنوان (Arabic Title)
                </label>
                <input
                  type="text"
                  value={templateForm.arabic_title}
                  onChange={(e) =>
                    setTemplateForm({
                      ...templateForm,
                      arabic_title: e.target.value,
                    })
                  }
                  placeholder="مثال: شَهَادَةُ حِفْظِ القُرْآنِ الكَرِيمِ"
                  className="h-11 w-full rounded-xl border border-input bg-background px-4 text-right text-base font-bold outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">
                ذیلی عنوان / شعبہ (Subtitle / Department)
              </label>
              <input
                type="text"
                value={templateForm.subtitle}
                onChange={(e) =>
                  setTemplateForm({ ...templateForm, subtitle: e.target.value })
                }
                placeholder="مثال: شعبہ تحفیظِ قرآنِ کریم کی باوقار سند"
                className="h-11 w-full rounded-xl border border-input bg-background px-4 text-right text-sm outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-1.5">
                  الدرجات / گریڈ (Grade)
                </label>
                <input
                  type="text"
                  value={templateForm.grade}
                  onChange={(e) =>
                    setTemplateForm({ ...templateForm, grade: e.target.value })
                  }
                  placeholder="مثال: ممتاز یا ۱۰۰ (ممتاز)"
                  className="h-11 w-full rounded-xl border border-input bg-background px-4 text-right text-sm outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-foreground mb-1.5">
                  دعائیہ کلمہ (Dua Footer)
                </label>
                <input
                  type="text"
                  value={templateForm.dua}
                  onChange={(e) =>
                    setTemplateForm({ ...templateForm, dua: e.target.value })
                  }
                  placeholder="مثال: بارک اللّٰہ فی علمہٖ وعملہٖ فی الدارین"
                  className="h-11 w-full rounded-xl border border-input bg-background px-4 text-right text-sm outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>
            </div>

            {/* Helper Tag Buttons for Variables */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5 space-y-3">
              <span className="text-xs sm:text-sm font-bold text-foreground block">
                دستیاب خودکار متغیرات (کلک کرنے پر کاپی ہو جائیں گے):
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  "{student_name}",
                  "{guardian_name}",
                  "{date_of_birth}",
                  "{address}",
                  "{class_name}",
                  "{registration_number}",
                  "{year}",
                  "{hijri_year}",
                  "{madrasa_name}",
                  "{principal_name}",
                  "{location}",
                ].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(tag);
                      toast.success(`کاپی ہو گیا: ${tag}`);
                    }}
                    className="font-mono text-xs bg-card hover:bg-primary hover:text-primary-foreground border border-border/80 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shadow-xs"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">
                سند کی عبارت — برائے طلبہ (بنین / Male Body Text) *
              </label>
              <textarea
                rows={5}
                value={templateForm.body_text_male}
                onChange={(e) =>
                  setTemplateForm({
                    ...templateForm,
                    body_text_male: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-input bg-background p-4 text-right text-sm leading-relaxed outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all font-sans"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">
                سند کی عبارت — برائے طالبات (بنات / Female Body Text)
              </label>
              <textarea
                rows={5}
                value={templateForm.body_text_female}
                onChange={(e) =>
                  setTemplateForm({
                    ...templateForm,
                    body_text_female: e.target.value,
                  })
                }
                placeholder="اگر خالی چھوڑا جائے تو طلبہ والی عبارت ہی استعمال ہوگی..."
                className="w-full rounded-xl border border-input bg-background p-4 text-right text-sm leading-relaxed outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all font-sans"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-1.5">
                  دستخطی عہدے (Signatures — کوما سے الگ کریں)
                </label>
                <input
                  type="text"
                  value={templateForm.signatures}
                  onChange={(e) =>
                    setTemplateForm({
                      ...templateForm,
                      signatures: e.target.value,
                    })
                  }
                  placeholder="مثال: ختم ادارہ, توقیع الاستاذ, توقیع المدير"
                  className="h-11 w-full rounded-xl border border-input bg-background px-4 text-right text-sm outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-foreground mb-1.5">
                  کتبِ درسیہ (Curriculum Books — اختیاری، کوما سے الگ کریں)
                </label>
                <input
                  type="text"
                  value={templateForm.curriculum_books}
                  onChange={(e) =>
                    setTemplateForm({
                      ...templateForm,
                      curriculum_books: e.target.value,
                    })
                  }
                  placeholder="مثال: معلم التجويد, المقدمة الجزرية, تفهيم الوقوف"
                  className="h-11 w-full rounded-xl border border-input bg-background px-4 text-right text-sm outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="px-6 sm:px-8 py-4 bg-muted/20 border-t border-border flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsTemplateModalOpen(false)}
              disabled={isSavingTemplate}
              className="h-11 px-5 rounded-xl"
            >
              منسوخ کریں
            </Button>
            <Button
              type="button"
              onClick={handleSaveTemplate}
              disabled={isSavingTemplate}
              className="h-11 px-6 rounded-xl gap-2 font-bold"
            >
              {isSavingTemplate ? "محفوظ ہو رہا ہے..." : "محفوظ کریں (Save)"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 2: DELETE CONFIRMATION DIALOG                                       */}
      {/* ========================================================================= */}
      <Dialog
        open={Boolean(deletingTemplate)}
        onOpenChange={(open) => {
          if (!open) setDeletingTemplate(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-rose-600 flex items-center gap-2">
              <Trash2 className="size-5" />
              سند حذف کرنے کی تصدیق
            </DialogTitle>
            <DialogDescription>
              کیا آپ واقعی سند{" "}
              <b>&quot;{deletingTemplate?.arabic_title || deletingTemplate?.title}&quot;</b>{" "}
              کو حذف کرنا چاہتے ہیں؟ یہ عمل واپس نہیں لیا جا سکے گا۔
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex items-center justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingTemplate(null)}
              disabled={isDeleting}
            >
              منسوخ کریں
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteTemplate}
              disabled={isDeleting}
              className="gap-2 font-bold"
            >
              {isDeleting ? "حذف ہو رہا ہے..." : "ہاں، حذف کریں"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
