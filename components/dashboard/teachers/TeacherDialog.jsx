"use client";

import { useState } from "react";
import Image from "next/image";
import { GraduationCap, ImageUp, Plus, UserRound, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getMediaUrl } from "@/lib/apiClient";
import { getApiErrorMessage } from "@/lib/toast";

const inputClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-right text-sm outline-none focus:ring-3 focus:ring-ring/50";

export const EDUCATION_CATEGORIES = {
  dini: "دینی تعلیم",
  modern: "عصری تعلیم",
  specialization: "تخصص / کورس",
};

const emptyQualification = () => ({
  category: "dini",
  degree: "",
  institution: "",
  board: "",
  year: "",
  grade: "",
});

function normalizeInitialQualifications(rawList) {
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return [emptyQualification()];
  }
  return rawList.map((item) => ({
    category: item?.category || "dini",
    degree: item?.degree || "",
    institution: item?.institution || "",
    board: item?.board || "",
    year: item?.year || "",
    grade: item?.grade || "",
  }));
}

export default function TeacherDialog({
  open,
  onOpenChange,
  teacher,
  isPending,
  error,
  onSubmit,
}) {
  const [photoPreview, setPhotoPreview] = useState(
    teacher?.photo ? getMediaUrl(teacher.photo) : "",
  );
  const [qualifications, setQualifications] = useState(() =>
    normalizeInitialQualifications(teacher?.educational_details),
  );

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    setPhotoPreview(
      file
        ? URL.createObjectURL(file)
        : teacher?.photo
          ? getMediaUrl(teacher.photo)
          : "",
    );
  }

  function updateQualification(index, field, value) {
    setQualifications((rows) =>
      rows.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row,
      ),
    );
  }

  function removeQualification(index) {
    setQualifications((rows) => {
      if (rows.length <= 1) return [emptyQualification()];
      return rows.filter((_, rowIndex) => rowIndex !== index);
    });
  }

  async function submit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("role", "teacher");
    formData.set("is_active", formData.has("is_active") ? "true" : "false");
    formData.set(
      "is_residential",
      formData.has("is_residential") ? "true" : "false",
    );
    if (!formData.get("photo")?.name) formData.delete("photo");

    const cleanedQualifications = qualifications
      .map((item) => ({
        category: item.category || "dini",
        degree: item.degree.trim(),
        institution: item.institution.trim(),
        board: item.board.trim(),
        year: item.year.trim(),
        grade: item.grade.trim(),
      }))
      .filter(
        (item) =>
          item.degree ||
          item.institution ||
          item.board ||
          item.year ||
          item.grade,
      );

    formData.set("educational_details", JSON.stringify(cleanedQualifications));

    await onSubmit(formData);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        className="text-right max-w-3xl lg:max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden"
      >
        <DialogHeader className="px-6 py-4 border-b border-border bg-card">
          <DialogTitle>
            {teacher ? "استاد میں ترمیم" : "نیا استاد شامل کریں"}
          </DialogTitle>
          <DialogDescription>
            استاد کی ذاتی معلومات اور دینی و عصری تعلیمی تفصیلات درج کریں۔
          </DialogDescription>
        </DialogHeader>

        <form
          key={teacher?.id || "new"}
          onSubmit={submit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {/* Personal & Basic Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {photoPreview ? (
                  <Image
                    src={photoPreview}
                    alt=""
                    width={64}
                    height={64}
                    unoptimized
                    className="size-16 rounded-xl object-cover border border-border"
                  />
                ) : (
                  <div className="grid size-16 place-items-center rounded-xl bg-primary/10 text-primary">
                    <UserRound className="size-7" aria-hidden="true" />
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium">استاد کی تصویر</p>
                  <label
                    htmlFor="teacher-photo"
                    className="mt-2 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/80"
                  >
                    <ImageUp className="size-4" aria-hidden="true" />
                    تصویر منتخب کریں
                  </label>
                  <input
                    id="teacher-photo"
                    name="photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={handlePhotoChange}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-right text-sm font-medium">
                  استاد کا نام *
                  <input
                    name="full_name"
                    defaultValue={teacher?.full_name || ""}
                    required
                    dir="rtl"
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1.5 text-right text-sm font-medium">
                  موبائل نمبر *
                  <input
                    name="phone"
                    defaultValue={teacher?.phone || ""}
                    required
                    dir="ltr"
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1.5 text-right text-sm font-medium">
                  شناختی کارڈ
                  <input
                    name="cnic"
                    defaultValue={teacher?.cnic || ""}
                    dir="ltr"
                    placeholder="00000-0000000-0"
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1.5 text-right text-sm font-medium">
                  تاریخ تقرری *
                  <input
                    name="hire_date"
                    type="date"
                    defaultValue={teacher?.hire_date || ""}
                    required
                    dir="ltr"
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    name="is_residential"
                    type="checkbox"
                    defaultChecked={teacher?.is_residential}
                  />
                  رہائشی استاد
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    name="is_active"
                    type="checkbox"
                    defaultChecked={teacher ? teacher.is_active : true}
                  />
                  فعال
                </label>
              </div>
            </div>

            {/* Educational Details Section */}
            <div className="rounded-xl border border-border bg-muted/20 p-4 sm:p-5 space-y-5">
              <div className="flex items-start gap-2.5 border-b border-border/70 pb-3">
                <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <GraduationCap className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    تعلیمی تفصیلات (Educational Details)
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    دینی و عصری تعلیم، تخصص، ادارہ فراغت اور حاصل کردہ اسناد کا
                    ریکارڈ درج کریں۔
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-right text-sm font-medium">
                  دینی تعلیم / اعلیٰ سند
                  <input
                    name="religious_education"
                    defaultValue={teacher?.religious_education || ""}
                    placeholder="مثال: الشہادۃ العالمیہ، حفظ و تجوید"
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1.5 text-right text-sm font-medium">
                  عصری تعلیم
                  <input
                    name="modern_education"
                    defaultValue={teacher?.modern_education || ""}
                    placeholder="مثال: بی اے، ایم اے اسلامیات"
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1.5 text-right text-sm font-medium">
                  اختصاص / تدریسی مہارت
                  <input
                    name="specialization"
                    defaultValue={teacher?.specialization || ""}
                    placeholder="مثال: فقہ، حدیث، تفسیر، تجوید و قراءات"
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1.5 text-right text-sm font-medium">
                  جامعہ / ادارہ فراغت
                  <input
                    name="graduation_institute"
                    defaultValue={teacher?.graduation_institute || ""}
                    placeholder="مثال: جامعہ دارالعلوم / وفاق المدارس العربیہ"
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1.5 text-right text-sm font-medium">
                  سالِ فراغت
                  <input
                    name="graduation_year"
                    defaultValue={teacher?.graduation_year || ""}
                    placeholder="مثال: 2018 یا 1439ھ"
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1.5 text-right text-sm font-medium">
                  دیگر اسناد / تعلیمی نوٹس
                  <input
                    name="education_notes"
                    defaultValue={teacher?.education_notes || ""}
                    placeholder="مثال: اجازۃ الحدیث، تدریسی کورسز"
                    className={inputClass}
                  />
                </label>
              </div>

              {/* Structured Degrees / Sanads List */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground">
                    حاصل کردہ اسناد و ڈگریوں کی تفصیل (تفصیلی ریکارڈ)
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 text-xs"
                    onClick={() =>
                      setQualifications((rows) => [...rows, emptyQualification()])
                    }
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    مزید سند / ڈگری شامل کریں
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {qualifications.map((item, index) => (
                    <div
                      key={index}
                      className="grid gap-2.5 rounded-xl border border-border bg-card p-3 sm:grid-cols-2 lg:grid-cols-6 items-center"
                    >
                      <select
                        value={item.category}
                        onChange={(e) =>
                          updateQualification(index, "category", e.target.value)
                        }
                        aria-label="تعلیم کی قسم"
                        className={inputClass}
                      >
                        {Object.entries(EDUCATION_CATEGORIES).map(
                          ([val, label]) => (
                            <option key={val} value={val}>
                              {label}
                            </option>
                          ),
                        )}
                      </select>
                      <input
                        value={item.degree}
                        onChange={(e) =>
                          updateQualification(index, "degree", e.target.value)
                        }
                        placeholder="سند / ڈگری کا نام"
                        className={inputClass}
                      />
                      <input
                        value={item.institution}
                        onChange={(e) =>
                          updateQualification(
                            index,
                            "institution",
                            e.target.value,
                          )
                        }
                        placeholder="ادارہ / جامعہ / اسکول"
                        className={inputClass}
                      />
                      <input
                        value={item.board}
                        onChange={(e) =>
                          updateQualification(index, "board", e.target.value)
                        }
                        placeholder="وفاق / بورڈ / یونیورسٹی"
                        className={inputClass}
                      />
                      <input
                        value={item.year}
                        onChange={(e) =>
                          updateQualification(index, "year", e.target.value)
                        }
                        placeholder="سال"
                        className={inputClass}
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          value={item.grade}
                          onChange={(e) =>
                            updateQualification(index, "grade", e.target.value)
                          }
                          placeholder="تقدیر / درجہ"
                          className={inputClass}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="حذف کریں"
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                          onClick={() => removeQualification(index)}
                        >
                          <X className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                {getApiErrorMessage(error, "استاد کا ریکارڈ محفوظ نہیں ہو سکا۔")}
              </p>
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t border-border bg-muted/20">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              منسوخ
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "..." : "محفوظ کریں"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
