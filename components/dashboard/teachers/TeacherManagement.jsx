"use client";

import { useDeferredValue, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";

import TeacherDialog from "@/components/dashboard/teachers/TeacherDialog";
import { Button } from "@/components/ui/button";
import { TableLoadingSkeleton } from "@/components/ui/loading-skeleton";
import {
  useCreateTeacher,
  useDeleteTeacher,
  useTeachers,
  useUpdateTeacher,
} from "@/hooks/useTeachers";
import { getApiErrorMessage, toast } from "@/lib/toast";
import { getMediaUrl } from "@/lib/apiClient";

const text = {
  title: "اساتذہ کا انتظام",
  description:
    "حفظ ڈائری کی تصدیق اور حلقہ کی رہنمائی کے لیے اساتذہ کا ریکارڈ بنائیں۔",
  add: "نیا استاد",
  search: "استاد، موبائل یا تعلیمی قابلیت تلاش کریں",
  name: "استاد کا نام",
  education: "تعلیمی قابلیت",
  phone: "موبائل نمبر",
  cnic: "شناختی کارڈ",
  hireDate: "تاریخ تقرری",
  residential: "رہائشی استاد",
  active: "فعال",
  inactive: "غیر فعال",
  edit: "ترمیم کریں",
  delete: "حذف کریں",
  empty: "کوئی استاد نہیں ملا۔",
  error: "اساتذہ لوڈ نہیں ہو سکے۔",
  saveError: "استاد کا ریکارڈ محفوظ نہیں ہو سکا۔",
  deleteError: "استاد حذف نہیں ہو سکا۔",
  created: "استاد شامل ہو گیا",
  updated: "استاد میں ترمیم ہو گئی",
  deleted: "استاد حذف ہو گیا",
  confirm: "کیا آپ یہ استاد حذف کرنا چاہتے ہیں؟",
};

export default function TeacherManagement() {
  const [query, setQuery] = useState("");
  const [teacher, setTeacher] = useState(null);
  const [open, setOpen] = useState(false);
  const deferredQuery = useDeferredValue(query.toLowerCase().trim());
  const { data: teachers = [], isLoading, isError, refetch } = useTeachers();
  const createTeacher = useCreateTeacher();
  const updateTeacher = useUpdateTeacher();
  const deleteTeacher = useDeleteTeacher();
  const visibleTeachers = teachers.filter((item) =>
    [
      item.full_name,
      item.phone,
      item.cnic,
      item.religious_education,
      item.modern_education,
      item.specialization,
      item.graduation_institute,
    ].some((value) => value?.toLowerCase().includes(deferredQuery)),
  );
  const pending = createTeacher.isPending || updateTeacher.isPending;
  const mutationError = createTeacher.error || updateTeacher.error;
  function add() {
    setTeacher(null);
    setOpen(true);
  }
  async function save(data) {
    try {
      if (teacher) {
        await updateTeacher.mutateAsync({ id: teacher.id, data });
        toast.success(text.updated);
      } else {
        await createTeacher.mutateAsync(data);
        toast.success(text.created);
      }
    } catch (error) {
      toast.error(text.saveError, getApiErrorMessage(error, text.saveError));
      throw error;
    }
  }
  async function remove(item) {
    if (!window.confirm(text.confirm)) return;
    try {
      await deleteTeacher.mutateAsync(item.id);
      toast.success(text.deleted);
    } catch (error) {
      toast.error(
        text.deleteError,
        getApiErrorMessage(error, text.deleteError),
      );
    }
  }
  return (
    <div className="space-y-6 lg:space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">عملہ</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{text.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {text.description}
          </p>
        </div>
        <Button type="button" onClick={add}>
          <Plus aria-hidden="true" />
          {text.add}
        </Button>
      </header>
      <section className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-5">
          <label className="relative block max-w-sm">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={text.search}
              className="h-10 w-full rounded-lg border border-input bg-background pr-9 pl-3 text-sm outline-none focus:ring-3 focus:ring-ring/50"
            />
          </label>
        </div>
        {isError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-destructive">{text.error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => refetch()}
            >
              دوبارہ کوشش کریں
            </Button>
          </div>
        ) : isLoading ? (
          <TableLoadingSkeleton
            rows={5}
            columns={8}
            className="rounded-none border-0"
          />
        ) : visibleTeachers.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {text.empty}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-right text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  {[
                    text.name,
                    text.education,
                    text.phone,
                    text.cnic,
                    text.hireDate,
                    text.residential,
                    text.active,
                    "کارروائی",
                  ].map((label) => (
                    <th key={label} className="px-5 py-4 font-medium">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleTeachers.map((item) => {
                  const primaryEducation =
                    item.religious_education ||
                    item.modern_education ||
                    item.educational_details?.[0]?.degree ||
                    "";
                  const secondaryEducation = [
                    item.religious_education ? item.modern_education : "",
                    item.specialization,
                  ]
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <tr key={item.id} className="hover:bg-muted/40">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {item.photo ? (
                            <Image
                              src={getMediaUrl(item.photo)}
                              alt=""
                              width={36}
                              height={36}
                              unoptimized
                              className="size-9 rounded-full object-cover"
                            />
                          ) : (
                            <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary">
                              <UserRound className="size-4" />
                            </span>
                          )}
                          <span className="font-semibold">
                            {item.full_name}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 max-w-[16rem]">
                        {primaryEducation ? (
                          <div className="space-y-0.5">
                            <p className="font-medium text-foreground truncate">
                              {primaryEducation}
                            </p>
                            {secondaryEducation && (
                              <p className="text-xs text-muted-foreground truncate">
                                {secondaryEducation}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4" dir="ltr">
                        {item.phone}
                      </td>
                      <td className="px-5 py-4" dir="ltr">
                        {item.cnic || "—"}
                      </td>
                      <td className="px-5 py-4" dir="ltr">
                        {item.hire_date}
                      </td>
                      <td className="px-5 py-4">
                        {item.is_residential ? text.active : "—"}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={
                            item.is_active
                              ? "text-success"
                              : "text-muted-foreground"
                          }
                        >
                          {item.is_active ? text.active : text.inactive}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <Link href={`/dashboard/teachers/${item.id}`}>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="تفصیلات دیکھیں"
                          >
                            <Eye aria-hidden="true" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={text.edit}
                          onClick={() => {
                            setTeacher(item);
                            setOpen(true);
                          }}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          aria-label={text.delete}
                          onClick={() => remove(item)}
                        >
                          <Trash2 />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <TeacherDialog
        key={teacher?.id || "new"}
        open={open}
        onOpenChange={setOpen}
        teacher={teacher}
        isPending={pending}
        error={mutationError}
        onSubmit={save}
      />
    </div>
  );
}
