"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CreditCard,
  FileText,
  GraduationCap,
  House,
  Pencil,
  Phone,
  Sparkles,
  UserRound,
} from "lucide-react";

import TeacherDialog, {
  EDUCATION_CATEGORIES,
} from "@/components/dashboard/teachers/TeacherDialog";
import { PrintSingleTeacherIdCardButton } from "@/components/dashboard/teachers/PrintTeacherIdCardsButton";
import { Button } from "@/components/ui/button";
import { DetailLoadingSkeleton } from "@/components/ui/loading-skeleton";
import { useTeacher, useUpdateTeacher } from "@/hooks/useTeachers";
import { getMediaUrl } from "@/lib/apiClient";
import { getApiErrorMessage, toast } from "@/lib/toast";

const text = {
  back: "اساتذہ کی فہرست",
  teacher: "استاد",
  edit: "ترمیم کریں",
  phone: "موبائل نمبر",
  cnic: "شناختی کارڈ",
  hireDate: "تاریخ تقرری",
  residential: "رہائشی حیثیت",
  status: "حیثیت",
  yes: "رہائشی",
  no: "غیر رہائشی",
  active: "فعال",
  inactive: "غیر فعال",
  error: "استاد کا ریکارڈ لوڈ نہیں ہو سکا۔",
  updated: "استاد میں ترمیم ہو گئی",
  saveError: "استاد کا ریکارڈ محفوظ نہیں ہو سکا۔",
};

export default function TeacherDetails({ teacherId }) {
  const [editOpen, setEditOpen] = useState(false);
  const { data: teacher, isLoading, isError } = useTeacher(teacherId);
  const updateTeacher = useUpdateTeacher();

  if (isLoading) return <DetailLoadingSkeleton />;
  if (isError)
    return (
      <p className="rounded-xl border border-destructive bg-destructive/10 p-5 text-sm text-destructive">
        {text.error}
      </p>
    );

  async function handleSave(formData) {
    try {
      await updateTeacher.mutateAsync({ id: teacher.id, data: formData });
      toast.success(text.updated);
    } catch (error) {
      toast.error(text.saveError, getApiErrorMessage(error, text.saveError));
      throw error;
    }
  }

  const details = [
    [text.phone, teacher.phone, Phone, true],
    [text.cnic, teacher.cnic, CreditCard, true],
    [text.hireDate, teacher.hire_date, CalendarDays, true],
    [text.residential, teacher.is_residential ? text.yes : text.no, House],
    [
      text.status,
      teacher.is_active ? text.active : text.inactive,
      BriefcaseBusiness,
    ],
  ];

  const educationSummary = [
    ["دینی تعلیم / اعلیٰ سند", teacher.religious_education, BookOpen],
    ["عصری تعلیم", teacher.modern_education, GraduationCap],
    ["اختصاص / تدریسی مہارت", teacher.specialization, Sparkles],
    ["جامعہ / ادارہ فراغت", teacher.graduation_institute, Building2],
    ["سالِ فراغت", teacher.graduation_year, CalendarDays],
  ];

  const qualifications = Array.isArray(teacher.educational_details)
    ? teacher.educational_details
    : [];

  return (
    <div className="space-y-6 lg:space-y-8">
      <Link
        href="/dashboard/teachers"
        className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:opacity-70"
      >
        <ArrowRight className="size-4" aria-hidden="true" />
        {text.back}
      </Link>

      <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
        <div className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-center">
          {teacher.photo ? (
            <Image
              src={getMediaUrl(teacher.photo)}
              alt={teacher.full_name}
              width={96}
              height={96}
              unoptimized
              className="size-24 rounded-2xl object-cover"
            />
          ) : (
            <div className="grid size-24 place-items-center rounded-2xl bg-primary/10 text-primary">
              <UserRound className="size-10" />
            </div>
          )}
          <div>
            <p className="text-sm text-muted-foreground">{text.teacher}</p>
            <h1 className="mt-1 text-3xl font-bold">{teacher.full_name}</h1>
            {(teacher.religious_education || teacher.specialization) && (
              <p className="mt-1.5 text-sm font-medium text-primary">
                {[teacher.religious_education, teacher.specialization]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:mr-auto">
            <PrintSingleTeacherIdCardButton teacher={teacher} />
            <Button
              type="button"
              onClick={() => setEditOpen(true)}
              className="gap-1.5"
            >
              <Pencil className="size-4" aria-hidden="true" />
              {text.edit}
            </Button>
            <Link href="/dashboard/teachers">
              <Button type="button" variant="outline">
                {text.back}
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {details.map(([label, value, Icon, ltr]) => (
            <article
              key={label}
              className="flex items-center gap-3 rounded-xl bg-muted p-4"
            >
              <div className="grid size-10 place-items-center rounded-lg bg-background text-primary">
                <Icon className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p
                  className="mt-1 truncate text-sm font-semibold"
                  dir={ltr ? "ltr" : undefined}
                >
                  {value || "—"}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Educational Details Section */}
      <section className="rounded-xl border border-border bg-card p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <GraduationCap className="size-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold">تعلیمی تفصیلات اور اسناد</h2>
              <p className="text-xs text-muted-foreground">
                استاد کی دینی و عصری تعلیم، اختصاص اور حاصل کردہ اسناد کا مکمل
                ریکارڈ
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditOpen(true)}
            className="gap-1.5"
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            تعلیمی تفصیلات اپ ڈیٹ کریں
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {educationSummary.map(([label, value, Icon]) => (
            <article
              key={label}
              className="flex items-center gap-3 rounded-xl bg-muted/60 p-4 border border-border/60"
            >
              <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-background text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 text-sm font-semibold">{value || "—"}</p>
              </div>
            </article>
          ))}
        </div>

        {qualifications.length > 0 ? (
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Award className="size-4 text-primary" aria-hidden="true" />
              حاصل کردہ اسناد و ڈگریاں ({qualifications.length})
            </h3>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[40rem] text-right text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">قسم</th>
                    <th className="px-4 py-3 font-medium">سند / ڈگری</th>
                    <th className="px-4 py-3 font-medium">ادارہ / جامعہ</th>
                    <th className="px-4 py-3 font-medium">وفاق / بورڈ</th>
                    <th className="px-4 py-3 font-medium">سال</th>
                    <th className="px-4 py-3 font-medium">تقدیر / درجہ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {qualifications.map((item, index) => (
                    <tr key={index} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                          {EDUCATION_CATEGORIES[item.category] ||
                            item.category ||
                            "دینی تعلیم"}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {item.degree || "—"}
                      </td>
                      <td className="px-4 py-3">{item.institution || "—"}</td>
                      <td className="px-4 py-3">{item.board || "—"}</td>
                      <td className="px-4 py-3">{item.year || "—"}</td>
                      <td className="px-4 py-3">{item.grade || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            ابھی تک تفصیلی اسناد یا ڈگریاں شامل نہیں کی گئی ہیں۔
          </div>
        )}

        {teacher.education_notes && (
          <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4">
            <FileText
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold text-muted-foreground">
                دیگر اسناد و تعلیمی نوٹس
              </p>
              <p className="mt-1 text-sm leading-relaxed">
                {teacher.education_notes}
              </p>
            </div>
          </div>
        )}
      </section>

      <TeacherDialog
        key={teacher.id}
        open={editOpen}
        onOpenChange={setEditOpen}
        teacher={teacher}
        isPending={updateTeacher.isPending}
        error={updateTeacher.error}
        onSubmit={handleSave}
      />
    </div>
  );
}
