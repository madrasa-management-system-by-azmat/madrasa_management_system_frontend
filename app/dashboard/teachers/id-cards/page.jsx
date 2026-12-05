"use client";

import { useDeferredValue, useEffect, useState } from "react";
import Image from "next/image";
import { CreditCard, Info, Search, UsersRound } from "lucide-react";

import PrintTeacherIdCardsButton, {
  PrintSingleTeacherIdCardButton,
} from "@/components/dashboard/teachers/PrintTeacherIdCardsButton";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTeachers } from "@/hooks/useTeachers";
import { getMadrasaProfile } from "@/lib/api/settings";
import { getMediaUrl } from "@/lib/apiClient";
import { getTeacherIdPayload } from "@/lib/teacherIdCardPrint";

const inputClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-right text-sm outline-none focus:ring-3 focus:ring-ring/50";

const initials = (name) =>
  name
    ?.split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join(" ") || "—";

export default function TeacherIdCardsPage() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [selectedIds, setSelectedIds] = useState([]);
  const [profile, setProfile] = useState(null);
  const deferredQuery = useDeferredValue(query.toLowerCase().trim());

  const { data: teachers = [], isLoading, isError, refetch } = useTeachers();

  useEffect(() => {
    let mounted = true;
    getMadrasaProfile()
      .then((data) => {
        if (mounted) setProfile(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const visibleTeachers = teachers.filter((item) => {
    if (statusFilter === "active" && !item.is_active) return false;
    if (statusFilter === "inactive" && item.is_active) return false;
    if (!deferredQuery) return true;
    const teacherCode = `tch-${String(item.id).padStart(4, "0")}`;
    return [
      item.full_name,
      item.phone,
      item.cnic,
      item.religious_education,
      item.modern_education,
      item.specialization,
      teacherCode,
    ].some((value) => value?.toLowerCase().includes(deferredQuery));
  });

  const visibleIdSet = new Set(visibleTeachers.map((t) => t.id));
  const activeSelectedIds = selectedIds.filter((id) => visibleIdSet.has(id));
  const teachersToPrint =
    activeSelectedIds.length > 0
      ? visibleTeachers.filter((t) => activeSelectedIds.includes(t.id))
      : visibleTeachers;

  const allVisibleSelected =
    visibleTeachers.length > 0 &&
    visibleTeachers.every((t) => activeSelectedIds.includes(t.id));

  function toggleSelectAll() {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleTeachers.map((t) => t.id));
    }
  }

  function toggleOne(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  return (
    <div dir="rtl" className="mx-auto max-w-5xl space-y-6 lg:space-y-8">
      <header>
        <p className="flex items-center gap-2 text-sm font-medium text-primary">
          <CreditCard className="size-4" />
          اساتذہ کا انتظام
        </p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
          استاد شناختی کارڈ
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          اساتذہ کی فہرست دیکھیں، مطلوبہ اساتذہ منتخب کریں، اور تمام یا کسی ایک
          استاد کا کارڈ پرنٹ کریں۔
        </p>
      </header>

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-[1fr_11rem_auto] sm:items-end">
          <label className="grid gap-2 text-sm font-medium">
            استاد تلاش کریں
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="نام، شناخت نمبر، موبائل یا تعلیم تلاش کریں"
                className={`${inputClass} pr-9`}
              />
            </div>
          </label>
          <label className="grid gap-2 text-sm font-medium">
            حیثیت
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={inputClass}
            >
              <option value="active">فعال اساتذہ</option>
              <option value="all">تمام اساتذہ</option>
              <option value="inactive">غیر فعال</option>
            </select>
          </label>
          <PrintTeacherIdCardsButton
            teachers={teachersToPrint}
            profile={profile}
            disabled={isLoading || !teachersToPrint.length}
          />
        </div>

        <div className="mt-5 rounded-xl bg-primary/10 p-4 text-sm text-primary">
          <p className="font-semibold">
            {activeSelectedIds.length > 0
              ? `${activeSelectedIds.length} منتخب اساتذہ پرنٹ کے لیے تیار ہیں`
              : `فہرست میں ${visibleTeachers.length} اساتذہ شامل ہیں`}
          </p>
          <p className="mt-1 text-primary/80">
            A4 پر ہر قطار میں ایک کارڈ کا فرنٹ اور اسی استاد کا بیک پرنٹ ہوگا:
            Front → Back۔ ایک شیٹ پر 4 قطاریں ہیں۔
          </p>
        </div>
      </section>

      {isError ? (
        <section className="rounded-xl border border-destructive/40 bg-destructive/5 p-8 text-center">
          <p className="text-sm text-destructive">اساتذہ لوڈ نہیں ہو سکے۔</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => refetch()}
          >
            دوبارہ کوشش کریں
          </Button>
        </section>
      ) : isLoading ? (
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-20 w-full" />
          ))}
        </section>
      ) : visibleTeachers.length === 0 ? (
        <section className="grid min-h-52 place-items-center rounded-xl border border-dashed border-border text-center">
          <div>
            <UsersRound className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">
              اس تلاش یا فلٹر کے مطابق کوئی استاد نہیں ملا۔
            </p>
          </div>
        </section>
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleSelectAll}
                aria-label="تمام اساتذہ منتخب کریں"
                className="size-4 cursor-pointer"
              />
              <div>
                <h2 className="font-bold">اساتذہ</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  ہر استاد کے لیے A6 سائز میں الگ فرنٹ اور بیک پرنٹ کیا جا سکتا
                  ہے، یا منتخب اساتذہ کے A4 کارڈ ایک ساتھ بنائیں۔
                </p>
              </div>
            </div>
            <span className="rounded-full bg-muted px-3 py-1 text-sm" dir="ltr">
              {visibleTeachers.length}
            </span>
          </div>

          <div className="divide-y divide-border">
            {visibleTeachers.map((teacher, index) => {
              const isSelected = activeSelectedIds.includes(teacher.id);
              const educationSummary = [
                teacher.religious_education || teacher.modern_education,
                teacher.specialization,
              ]
                .filter(Boolean)
                .join(" · ");

              return (
                <div
                  key={teacher.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleOne(teacher.id)}
                      aria-label={`${teacher.full_name} منتخب کریں`}
                      className="size-4 shrink-0 cursor-pointer"
                    />
                    {teacher.photo ? (
                      <Image
                        src={getMediaUrl(teacher.photo)}
                        alt={teacher.full_name}
                        width={48}
                        height={48}
                        unoptimized
                        className="size-12 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className={`grid size-12 shrink-0 place-items-center rounded-full text-sm font-bold ${index % 2 ? "bg-success/10 text-success" : "bg-info/10 text-info"}`}
                      >
                        {initials(teacher.full_name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {teacher.full_name}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        <span dir="ltr" className="font-mono font-medium">
                          {getTeacherIdPayload(teacher)}
                        </span>
                        {" · "}
                        <span dir="ltr">{teacher.phone}</span>
                        {educationSummary ? ` · ${educationSummary}` : ""}
                      </p>
                    </div>
                  </div>
                  <PrintSingleTeacherIdCardButton
                    teacher={teacher}
                    profile={profile}
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-info/10 text-info">
            <Info className="size-5" />
          </div>
          <div>
            <h2 className="font-bold">پرنٹ ترتیب</h2>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted-foreground">
              <li>
                A4: ہر صف میں <span dir="ltr">Front → Back</span> ہے، چار صفوں
                میں 4 مکمل کارڈ شامل ہیں۔
              </li>
              <li>
                A6: ایک استاد کے لیے پہلا صفحہ فرنٹ اور دوسرا صفحہ بیک ہے۔
              </li>
              <li>کارڈ کا اصل سائز 85.6 × 54 ملی میٹر رکھا گیا ہے۔</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
