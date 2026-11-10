"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit,
  Filter,
  MapPin,
  Plus,
  Printer,
  Search,
  Sparkles,
  Tags,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";

import TaqreebNavHeader from "@/components/dashboard/taqreeb/TaqreebNavHeader";
import { Button } from "@/components/ui/button";
import apiClient, { getMediaUrl } from "@/lib/apiClient";
import { getMadrasaProfile } from "@/lib/api/settings";
import {
  bulkAssignDuties,
  createDutyAssignment,
  createDutyCategory,
  deleteDutyAssignment,
  getDutyAssignments,
  getDutyCategories,
  getTaqreebEvents,
  updateDutyAssignment,
} from "@/lib/taqreebApi";
import { getTaqreebDutyCardsPrintHtml } from "@/lib/taqreebDutyCardPrint";
import { toast } from "@/lib/toast";

const STATUS_MAP = {
  assigned: { label: "مقرر", color: "bg-blue-500/10 text-blue-700 border-blue-500/20" },
  active: { label: "ڈیوٹی پر موجود", color: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" },
  completed: { label: "مکمل", color: "bg-gray-500/10 text-gray-700 border-gray-500/20" },
  absent: { label: "غیر حاضر", color: "bg-red-500/10 text-red-700 border-red-500/20" },
};

export default function TaqreebDutiesPage() {
  const searchParams = useSearchParams();
  const initialEventId = searchParams.get("event") || "";

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [duties, setDuties] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [assigneeTypeFilter, setAssigneeTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Students & Staff options for assignment
  const [studentsList, setStudentsList] = useState([]);
  const [staffList, setStaffList] = useState([]);

  // Single Assignment Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDuty, setEditingDuty] = useState(null);
  const [formData, setFormData] = useState({
    taqreeb: "",
    assignee_type: "student",
    student: "",
    staff: "",
    duty_category: "",
    duty_title: "",
    location: "",
    reporting_time: "بوقت صبح 8:00 بجے",
    instructions: "",
    status: "assigned",
  });

  // Bulk Assignment Modal
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkFormData, setBulkFormData] = useState({
    taqreeb: "",
    assignee_type: "student",
    assignee_ids: [],
    duty_category: "",
    duty_title: "",
    location: "",
    reporting_time: "بوقت صبح 8:00 بجے",
    instructions: "",
  });

  const [refreshIndex, setRefreshIndex] = useState(0);

  // Quick category creation inside modal
  const [quickCatOpen, setQuickCatOpen] = useState(false);
  const [quickCatTarget, setQuickCatTarget] = useState("single");
  const [quickCatName, setQuickCatName] = useState("");
  const [quickCatColor, setQuickCatColor] = useState("#0d9488");
  const [quickCatLoading, setQuickCatLoading] = useState(false);

  function loadDuties() {
    setRefreshIndex((prev) => prev + 1);
  }

  async function handleQuickCategorySubmit(e) {
    e.preventDefault();
    if (!quickCatName.trim()) {
      toast.error("شعبہ کا نام درج کرنا لازمی ہے۔");
      return;
    }
    try {
      setQuickCatLoading(true);
      const newCat = await createDutyCategory({
        name: quickCatName.trim(),
        color: quickCatColor,
        is_active: true,
      });
      setCategories((prev) => [...prev, newCat]);
      if (quickCatTarget === "single") {
        setFormData((prev) => ({ ...prev, duty_category: newCat.id }));
      } else {
        setBulkFormData((prev) => ({ ...prev, duty_category: newCat.id }));
      }
      toast.success(`نیا شعبہ "${newCat.name}" کامیابی سے شامل کر دیا گیا۔`);
      setQuickCatOpen(false);
      setQuickCatName("");
    } catch (err) {
      console.error("Error creating quick category:", err);
      const msg =
        err?.response?.data?.name?.[0] ||
        err?.response?.data?.error ||
        "شعبہ بنانے میں خرابی پیش آگئی۔";
      toast.error(msg);
    } finally {
      setQuickCatLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const [eventsData, categoriesData, studentsRes, staffRes] = await Promise.all([
          getTaqreebEvents(),
          getDutyCategories(),
          apiClient.get("students/", { params: { status: "active", page_size: 500 } }).catch(() => ({ data: [] })),
          apiClient.get("staff/", { params: { page_size: 200 } }).catch(() => ({ data: [] })),
        ]);
        if (!ignore) {
          const evList = eventsData.results || eventsData || [];
          setEvents(evList);
          setCategories(categoriesData.results || categoriesData || []);
          setStudentsList(studentsRes.data.results || studentsRes.data || []);
          setStaffList(staffRes.data.results || staffRes.data || []);

          if (!selectedEventId && evList.length > 0) {
            setSelectedEventId(String(evList[0].id));
          }
        }
      } catch {
        if (!ignore) {
          toast.error("خرابی", "ڈیٹا لوڈ کرنے میں مسئلہ پیش آیا۔");
        }
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [refreshIndex, selectedEventId]);

  useEffect(() => {
    let ignore = false;
    async function fetchDuties() {
      try {
        const params = {};
        if (selectedEventId) params.taqreeb = selectedEventId;
        const data = await getDutyAssignments(params);
        if (!ignore) {
          setDuties(data.results || data || []);
          setLoading(false);
        }
      } catch {
        if (!ignore) {
          toast.error("خرابی", "ڈیوٹیز لوڈ کرنے میں مسئلہ پیش آیا۔");
          setLoading(false);
        }
      }
    }
    fetchDuties();
    return () => {
      ignore = true;
    };
  }, [selectedEventId, refreshIndex]);

  function handleOpenCreateModal() {
    setEditingDuty(null);
    setFormData({
      taqreeb: selectedEventId || (events[0] ? String(events[0].id) : ""),
      assignee_type: "student",
      student: "",
      staff: "",
      duty_category: categories[0] ? String(categories[0].id) : "",
      duty_title: "",
      location: "",
      reporting_time: "بوقت صبح 8:00 بجے",
      instructions: "",
      status: "assigned",
    });
    setIsModalOpen(true);
  }

  function handleOpenEditModal(duty) {
    setEditingDuty(duty);
    setFormData({
      taqreeb: String(duty.taqreeb || selectedEventId),
      assignee_type: duty.assignee_type || "student",
      student: duty.student ? String(duty.student) : "",
      staff: duty.staff ? String(duty.staff) : "",
      duty_category: duty.duty_category ? String(duty.duty_category) : "",
      duty_title: duty.duty_title || "",
      location: duty.location || "",
      reporting_time: duty.reporting_time || "",
      instructions: duty.instructions || "",
      status: duty.status || "assigned",
    });
    setIsModalOpen(true);
  }

  function handleOpenBulkModal() {
    setBulkFormData({
      taqreeb: selectedEventId || (events[0] ? String(events[0].id) : ""),
      assignee_type: "student",
      assignee_ids: [],
      duty_category: categories[0] ? String(categories[0].id) : "",
      duty_title: "",
      location: "",
      reporting_time: "بوقت صبح 8:00 بجے",
      instructions: "",
    });
    setIsBulkModalOpen(true);
  }

  // Helper: Get map of already assigned duties for a specific event
  function getAssignedMap(eventId, currentDutyId = null) {
    const studentMap = {};
    const staffMap = {};
    duties.forEach((d) => {
      if (String(d.taqreeb) !== String(eventId)) return;
      if (currentDutyId && Number(d.id) === Number(currentDutyId)) return;
      if (d.student) {
        studentMap[d.student] = d.duty_title;
      }
      if (d.staff) {
        staffMap[d.staff] = d.duty_title;
      }
    });
    return { studentMap, staffMap };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formData.taqreeb || !formData.duty_title) {
      toast.error("خالی فیلڈ", "تقریب اور ڈیوٹی عنوان کا اندراج لازمی ہے۔");
      return;
    }

    const { studentMap, staffMap } = getAssignedMap(formData.taqreeb, editingDuty?.id);
    if (formData.assignee_type === "student" && formData.student) {
      const existing = studentMap[formData.student];
      if (existing) {
        toast.error("پہلے سے تفویض شدہ", `اس طالب علم کو پہلے ہی ڈیوٹی '${existing}' تفویض کی جا چکی ہے۔ ایک فرد کو صرف ایک ڈیوٹی دی جا سکتی ہے۔`);
        return;
      }
    } else if (formData.assignee_type === "teacher" && formData.staff) {
      const existing = staffMap[formData.staff];
      if (existing) {
        toast.error("پہلے سے تفویض شدہ", `اس استاد کو پہلے ہی ڈیوٹی '${existing}' تفویض کی جا چکی ہے۔ ایک فرد کو صرف ایک ڈیوٹی دی جا سکتی ہے۔`);
        return;
      }
    }

    startTransition(async () => {
      try {
        const payload = {
          taqreeb: Number(formData.taqreeb),
          duty_category: formData.duty_category ? Number(formData.duty_category) : null,
          duty_title: formData.duty_title,
          assignee_type: formData.assignee_type,
          location: formData.location,
          reporting_time: formData.reporting_time,
          instructions: formData.instructions,
          status: formData.status,
        };
        if (formData.assignee_type === "student") {
          payload.student = Number(formData.student);
          payload.staff = null;
        } else {
          payload.staff = Number(formData.staff);
          payload.student = null;
        }

        if (editingDuty) {
          await updateDutyAssignment(editingDuty.id, payload);
          toast.success("کامیابی", "ڈیوٹی کی تفصیلات تبدیل ہو گئیں۔");
        } else {
          await createDutyAssignment(payload);
          toast.success("کامیابی", "ڈیوٹی کامیابی سے تفویض کر دی گئی۔");
        }
        setIsModalOpen(false);
        loadDuties();
      } catch (err) {
        const errData = err.response?.data;
        const msg =
          errData?.student?.[0] ||
          errData?.staff?.[0] ||
          errData?.error ||
          errData?.message ||
          "محفوظ نہیں ہو سکا۔";
        toast.error("خرابی", msg);
      }
    });
  }

  async function handleBulkSubmit(e) {
    e.preventDefault();
    if (!bulkFormData.taqreeb || !bulkFormData.duty_title || bulkFormData.assignee_ids.length === 0) {
      toast.error("خالی فیلڈ", "تقریب، عنوان اور کم از کم ایک فرد کا انتخاب کریں۔");
      return;
    }

    startTransition(async () => {
      try {
        const res = await bulkAssignDuties({
          taqreeb: Number(bulkFormData.taqreeb),
          duty_category: bulkFormData.duty_category ? Number(bulkFormData.duty_category) : null,
          duty_title: bulkFormData.duty_title,
          assignee_type: bulkFormData.assignee_type,
          assignee_ids: bulkFormData.assignee_ids.map(Number),
          location: bulkFormData.location,
          reporting_time: bulkFormData.reporting_time,
          instructions: bulkFormData.instructions,
        });
        toast.success("کامیابی", res.message || "اجتماعی ڈیوٹی تفویض کر دی گئی۔");
        setIsBulkModalOpen(false);
        loadDuties();
      } catch (err) {
        const errData = err.response?.data;
        const msg =
          errData?.error ||
          errData?.message ||
          "محفوظ نہیں ہو سکا۔";
        toast.error("خرابی", msg);
      }
    });
  }

  async function handleDelete(duty) {
    if (!confirm(`کیا آپ واقعی "${duty.duty_title}" کی تفویض حذف کرنا چاہتے ہیں؟`)) {
      return;
    }
    try {
      await deleteDutyAssignment(duty.id);
      toast.success("حذف ہو گئی", "ڈیوٹی ریکارڈ حذف کر دیا گیا۔");
      loadDuties();
    } catch {
      toast.error("خرابی", "حذف کرنے میں ناکامی ہوئی۔");
    }
  }

  async function handleStatusChange(duty, newStatus) {
    try {
      await updateDutyAssignment(duty.id, { ...duty, status: newStatus });
      toast.success("تبدیل ہو گئی", `حالت ${STATUS_MAP[newStatus]?.label || newStatus} کر دی گئی۔`);
      loadDuties();
    } catch {
      toast.error("خرابی", "حالت تبدیل نہیں ہو سکی۔");
    }
  }

  async function handlePrintSingleCard(duty, orientation = "horizontal") {
    try {
      const profile = await getMadrasaProfile();
      const printHtml = await getTaqreebDutyCardsPrintHtml([duty], profile, {
        paperSize: "A6",
        orientation,
      });
      const printWin = window.open("", "_blank");
      if (!printWin) {
        toast.error("پرنٹ ونڈو بلاک ہے", "براہِ کرم پاپ اپ بلاکر بند کریں۔");
        return;
      }
      printWin.document.open();
      printWin.document.write(printHtml);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => printWin.print(), 350);
    } catch {
      toast.error("پرنٹ خرابی", "کارڈ پرنٹ کرنے میں مسئلہ پیش آیا۔");
    }
  }

  const filteredDuties = duties.filter((d) => {
    const matchesSearch =
      (d.duty_title && d.duty_title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (d.assignee_name && d.assignee_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (d.location && d.location.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (d.card_number && d.card_number.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = assigneeTypeFilter === "all" || d.assignee_type === assigneeTypeFilter;
    const matchesCategory = categoryFilter === "all" || String(d.duty_category) === categoryFilter;
    const matchesStatus = statusFilter === "all" || d.status === statusFilter;
    return matchesSearch && matchesType && matchesCategory && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <TaqreebNavHeader
        title="ڈیوٹی تفویض و ذمہ داریاں"
        subtitle="تقریب کے انتظام کے لیے طلبہ اور اساتذہ کو ذمہ داریاں تفویض کریں"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard/taqreeb/categories">
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5"
              >
                <Tags className="size-3.5" />
                ڈیوٹی شعبہ جات
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenBulkModal}
              className="text-xs"
            >
              <Users className="size-3.5 ml-1.5" />
              اجتماعی تفویض
            </Button>
            <Button
              onClick={handleOpenCreateModal}
              size="sm"
              className="text-xs bg-primary text-primary-foreground font-semibold"
            >
              <Plus className="size-4 ml-1.5" />
              ڈیوٹی تفویض کریں
            </Button>
          </div>
        }
      />

      {/* Event Selector & Filter Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 min-w-[240px]">
            <CalendarDays className="size-4 text-primary shrink-0" />
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full px-3 py-1.5 text-xs sm:text-sm font-bold bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="">تمام تقریبات</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({ev.event_date})
                </option>
              ))}
            </select>
          </div>

          <div className="relative min-w-[200px] flex-1">
            <Search className="size-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="فرد کا نام، ڈیوٹی عنوان، مقام تلاش کریں..."
              className="w-full pl-3 pr-9 py-1.5 text-xs bg-background border border-border rounded-lg focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={assigneeTypeFilter}
            onChange={(e) => setAssigneeTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg focus:outline-none"
          >
            <option value="all">تمام افراد (طلبہ و اساتذہ)</option>
            <option value="student">صرف طلبہ</option>
            <option value="teacher">صرف اساتذہ / عملہ</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg focus:outline-none"
          >
            <option value="all">تمام ڈیوٹی شعبہ جات</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg focus:outline-none"
          >
            <option value="all">تمام حالتیں</option>
            {Object.entries(STATUS_MAP).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Duties Table */}
      {loading ? (
        <div className="py-16 text-center text-muted-foreground text-sm font-semibold">
          ڈیوٹیز لوڈ ہو رہی ہیں...
        </div>
      ) : filteredDuties.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-border rounded-2xl bg-card">
          <UserCheck className="size-12 mx-auto text-muted-foreground/40 mb-3" />
          <h3 className="font-bold text-foreground text-base">کوئی ڈیوٹی تفویض نہیں کی گئی</h3>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            طلبہ یا اساتذہ کو تقریب کے انتظامات کے لیے ڈیوٹیز تفویض کریں۔
          </p>
          <Button onClick={handleOpenCreateModal} size="sm" className="text-xs">
            <Plus className="size-4 ml-1.5" />
            ڈیوٹی تفویض کریں
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-muted/60 text-muted-foreground font-bold border-b border-border">
                <tr>
                  <th className="p-3">کارڈ نمبر</th>
                  <th className="p-3">ذمہ دار فرد</th>
                  <th className="p-3">ڈیوٹی عنوان و شعبہ</th>
                  <th className="p-3">مقام و وقت</th>
                  <th className="p-3">حالت</th>
                  <th className="p-3 text-center">کارروائی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredDuties.map((duty) => {
                  const statusInfo = STATUS_MAP[duty.status] || STATUS_MAP.assigned;
                  const photoUrl = duty.assignee_photo ? getMediaUrl(duty.assignee_photo) : null;

                  return (
                    <tr key={duty.id} className="hover:bg-muted/30 transition-all">
                      <td className="p-3 font-mono font-bold text-foreground whitespace-nowrap">
                        {duty.card_number || `TQB-${duty.id}`}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <div className="size-8 rounded-full border border-border overflow-hidden bg-muted flex items-center justify-center shrink-0">
                            {photoUrl ? (
                              <img src={photoUrl} alt="" className="size-full object-cover" />
                            ) : (
                              <span className="font-bold text-xs text-muted-foreground">
                                {duty.assignee_name ? duty.assignee_name.charAt(0) : "—"}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-foreground text-xs sm:text-sm">
                              {duty.assignee_name}
                            </div>
                            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                              <span className="font-semibold text-primary">
                                {duty.assignee_type === "student" ? "طالب علم" : "استاد / عملہ"}
                              </span>
                              {duty.assignee_role_or_class && (
                                <>
                                  <span>·</span>
                                  <span>{duty.assignee_role_or_class}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-foreground text-xs sm:text-sm">
                          {duty.duty_title}
                        </div>
                        {duty.category_name && (
                          <div className="flex items-center gap-1 mt-0.5">
                            <span
                              className="size-2 rounded-full shrink-0"
                              style={{ backgroundColor: duty.category_color || "#3b82f6" }}
                            />
                            <span className="text-[11px] text-muted-foreground">
                              {duty.category_name}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {duty.location && (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="size-3 text-rose-500 shrink-0" />
                            <span>{duty.location}</span>
                          </div>
                        )}
                        {duty.reporting_time && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Clock className="size-3 text-amber-500 shrink-0" />
                            <span>{duty.reporting_time}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        <select
                          value={duty.status}
                          onChange={(e) => handleStatusChange(duty, e.target.value)}
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md border focus:outline-none cursor-pointer ${statusInfo.color}`}
                        >
                          {Object.entries(STATUS_MAP).map(([k, v]) => (
                            <option key={k} value={k}>{v.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePrintSingleCard(duty)}
                            className="h-7 px-2 text-[11px] flex items-center gap-1 text-emerald-700 dark:text-emerald-300"
                            title="کارڈ پرنٹ کریں"
                          >
                            <Printer className="size-3" />
                            <span>کارڈ</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEditModal(duty)}
                            className="size-7 text-muted-foreground hover:text-foreground"
                            title="ترمیم"
                          >
                            <Edit className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(duty)}
                            className="size-7 text-red-600 hover:text-red-700 hover:bg-red-500/10"
                            title="حذف"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Single Assignment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl text-right">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <h3 className="font-bold text-lg text-foreground">
                {editingDuty ? "ڈیوٹی میں ترمیم" : "نئی ڈیوٹی تفویض کریں"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  تقریب <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.taqreeb}
                  onChange={(e) => setFormData({ ...formData, taqreeb: e.target.value })}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                >
                  <option value="">تقریب منتخب کریں</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>{ev.title} ({ev.event_date})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  ذمہ دار فرد کی قسم <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, assignee_type: "student", staff: "" })}
                    className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                      formData.assignee_type === "student"
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:bg-muted"
                    }`}
                  >
                    طالب علم
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, assignee_type: "teacher", student: "" })}
                    className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                      formData.assignee_type === "teacher"
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:bg-muted"
                    }`}
                  >
                    استاد / عملہ
                  </button>
                </div>
              </div>

              {formData.assignee_type === "student" ? (
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    طالب علم منتخب کریں <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.student}
                    onChange={(e) => setFormData({ ...formData, student: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  >
                    <option value="">طالب علم منتخب کریں</option>
                    {studentsList.map((st) => {
                      const assignedDuty = getAssignedMap(formData.taqreeb || selectedEventId, editingDuty?.id).studentMap[st.id];
                      return (
                        <option
                          key={st.id}
                          value={st.id}
                          disabled={Boolean(assignedDuty)}
                          className={assignedDuty ? "text-muted-foreground bg-muted/40" : ""}
                        >
                          {st.full_name} ({st.registration_number || `ID: ${st.id}`})
                          {assignedDuty ? ` — [پہلے سے تفویض: ${assignedDuty}]` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    استاد / عملہ منتخب کریں <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.staff}
                    onChange={(e) => setFormData({ ...formData, staff: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  >
                    <option value="">استاد یا عملہ منتخب کریں</option>
                    {staffList.map((stf) => {
                      const assignedDuty = getAssignedMap(formData.taqreeb || selectedEventId, editingDuty?.id).staffMap[stf.id];
                      return (
                        <option
                          key={stf.id}
                          value={stf.id}
                          disabled={Boolean(assignedDuty)}
                          className={assignedDuty ? "text-muted-foreground bg-muted/40" : ""}
                        >
                          {stf.full_name} ({stf.role})
                          {assignedDuty ? ` — [پہلے سے تفویض: ${assignedDuty}]` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-foreground">
                      ڈیوٹی شعبہ
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickCatTarget("single");
                        setQuickCatOpen(true);
                      }}
                      className="text-[11px] text-primary hover:underline font-semibold flex items-center gap-1"
                    >
                      <Plus className="size-3" />
                      نیا شعبہ
                    </button>
                  </div>
                  <select
                    value={formData.duty_category}
                    onChange={(e) => setFormData({ ...formData, duty_category: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  >
                    <option value="">کوئی شعبہ نہیں</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    ڈیوٹی عنوان <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.duty_title}
                    onChange={(e) => setFormData({ ...formData, duty_title: e.target.value })}
                    placeholder="مثال: انچارج کھانا، معاون اسٹیج، استقبالیہ"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    مقام / پنڈال کی جگہ
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="مثال: مرکزی گیٹ، ڈائننگ ہال، اسٹیج"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    رپورٹنگ کا وقت
                  </label>
                  <input
                    type="text"
                    value={formData.reporting_time}
                    onChange={(e) => setFormData({ ...formData, reporting_time: e.target.value })}
                    placeholder="مثال: بوقت صبح 8:00 بجے"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  خصوصی ہدایات
                </label>
                <textarea
                  rows={2}
                  value={formData.instructions}
                  onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                  placeholder="ڈیوٹی کے متعلق کوئی اہم ہدایات..."
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  className="text-xs"
                >
                  منسوخ کریں
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="text-xs bg-primary text-primary-foreground font-semibold"
                >
                  {isPending ? "محفوظ ہو رہا ہے..." : editingDuty ? "تبدیل کریں" : "تفویض کریں"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Assignment Modal */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl text-right">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <h3 className="font-bold text-lg text-foreground">
                اجتماعی ڈیوٹی تفویض کریں
              </h3>
              <button
                onClick={() => setIsBulkModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleBulkSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  تقریب <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={bulkFormData.taqreeb}
                  onChange={(e) => setBulkFormData({ ...bulkFormData, taqreeb: e.target.value })}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                >
                  <option value="">تقریب منتخب کریں</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>{ev.title} ({ev.event_date})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBulkFormData({ ...bulkFormData, assignee_type: "student", assignee_ids: [] })}
                  className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                    bulkFormData.assignee_type === "student"
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover:bg-muted"
                  }`}
                >
                  طلبہ میں تفویض کریں
                </button>
                <button
                  type="button"
                  onClick={() => setBulkFormData({ ...bulkFormData, assignee_type: "teacher", assignee_ids: [] })}
                  className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                    bulkFormData.assignee_type === "teacher"
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover:bg-muted"
                  }`}
                >
                  اساتذہ میں تفویض کریں
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-foreground">
                      ڈیوٹی شعبہ
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickCatTarget("bulk");
                        setQuickCatOpen(true);
                      }}
                      className="text-[11px] text-primary hover:underline font-semibold flex items-center gap-1"
                    >
                      <Plus className="size-3" />
                      نیا شعبہ
                    </button>
                  </div>
                  <select
                    value={bulkFormData.duty_category}
                    onChange={(e) => setBulkFormData({ ...bulkFormData, duty_category: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  >
                    <option value="">کوئی شعبہ نہیں</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    ڈیوٹی عنوان <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bulkFormData.duty_title}
                    onChange={(e) => setBulkFormData({ ...bulkFormData, duty_title: e.target.value })}
                    placeholder="مثال: انتظام طعام رضاکار، صفائی معاون"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    مقام
                  </label>
                  <input
                    type="text"
                    value={bulkFormData.location}
                    onChange={(e) => setBulkFormData({ ...bulkFormData, location: e.target.value })}
                    placeholder="مثال: ڈائننگ ہال، گیٹ"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    رپورٹنگ کا وقت
                  </label>
                  <input
                    type="text"
                    value={bulkFormData.reporting_time}
                    onChange={(e) => setBulkFormData({ ...bulkFormData, reporting_time: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              {/* Multiple Selector Box */}
              <div>
                {(() => {
                  const bulkAssignedMap =
                    bulkFormData.assignee_type === "student"
                      ? getAssignedMap(bulkFormData.taqreeb || selectedEventId).studentMap
                      : getAssignedMap(bulkFormData.taqreeb || selectedEventId).staffMap;
                  const currentList =
                    bulkFormData.assignee_type === "student" ? studentsList : staffList;
                  const availablePersons = currentList.filter(
                    (p) => !bulkAssignedMap[p.id]
                  );

                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <label className="block text-xs font-bold text-foreground">
                          افراد منتخب کریں ({bulkFormData.assignee_ids.length} منتخب شدہ) <span className="text-red-500">*</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setBulkFormData({
                                ...bulkFormData,
                                assignee_ids: availablePersons.map((p) => p.id),
                              });
                            }}
                            className="text-[11px] text-primary hover:underline font-semibold"
                          >
                            دستیاب افراد ({availablePersons.length}) منتخب کریں
                          </button>
                          <span className="text-muted-foreground text-[10px]">|</span>
                          <button
                            type="button"
                            onClick={() => {
                              setBulkFormData({
                                ...bulkFormData,
                                assignee_ids: [],
                              });
                            }}
                            className="text-[11px] text-muted-foreground hover:underline"
                          >
                            سب غیر منتخب کریں
                          </button>
                        </div>
                      </div>

                      <div className="max-h-48 overflow-y-auto p-2 border border-border rounded-lg bg-background space-y-1">
                        {currentList.map((person) => {
                          const assignedDuty = bulkAssignedMap[person.id];
                          const isSelected = bulkFormData.assignee_ids.includes(person.id);
                          return (
                            <label
                              key={person.id}
                              className={`flex items-center justify-between gap-2 p-1.5 rounded-md text-xs transition-all ${
                                assignedDuty
                                  ? "opacity-55 cursor-not-allowed bg-muted/40"
                                  : isSelected
                                  ? "bg-primary/10 text-primary font-bold cursor-pointer"
                                  : "hover:bg-muted cursor-pointer"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  disabled={Boolean(assignedDuty)}
                                  checked={isSelected}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setBulkFormData({
                                        ...bulkFormData,
                                        assignee_ids: [...bulkFormData.assignee_ids, person.id],
                                      });
                                    } else {
                                      setBulkFormData({
                                        ...bulkFormData,
                                        assignee_ids: bulkFormData.assignee_ids.filter((id) => id !== person.id),
                                      });
                                    }
                                  }}
                                  className="rounded border-border text-primary"
                                />
                                <span>{person.full_name}</span>
                                {person.registration_number && (
                                  <span className="text-[10px] text-muted-foreground font-mono">
                                    ({person.registration_number})
                                  </span>
                                )}
                                {person.role && (
                                  <span className="text-[10px] text-muted-foreground">
                                    ({person.role})
                                  </span>
                                )}
                              </div>
                              {assignedDuty && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 font-medium shrink-0">
                                  پہلے سے تفویض شدہ: {assignedDuty}
                                </span>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsBulkModalOpen(false)}
                  className="text-xs"
                >
                  منسوخ کریں
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="text-xs bg-primary text-primary-foreground font-semibold"
                >
                  {isPending ? "تفویض ہو رہا ہے..." : "اجتماعی تفویض کریں"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Category Modal */}
      {quickCatOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl w-full max-w-sm shadow-2xl p-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-border mb-3">
              <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Tags className="size-4 text-primary" />
                نیا ڈیوٹی شعبہ بنائیں
              </h4>
              <button
                type="button"
                onClick={() => setQuickCatOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleQuickCategorySubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  شعبہ کا نام <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={quickCatName}
                  onChange={(e) => setQuickCatName(e.target.value)}
                  placeholder="مثال: استقبالیہ، انتظام طعام، نظم و ضبط"
                  className="w-full px-3 py-2 text-xs bg-background border border-border rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  شعبہ / کارڈ کا رنگ
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={quickCatColor}
                    onChange={(e) => setQuickCatColor(e.target.value)}
                    className="size-8 rounded border border-border cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={quickCatColor}
                    onChange={(e) => setQuickCatColor(e.target.value)}
                    className="w-24 px-2 py-1 text-xs bg-background border border-border rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuickCatOpen(false)}
                  className="text-xs"
                >
                  منسوخ
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={quickCatLoading}
                  className="text-xs bg-primary text-primary-foreground font-bold"
                >
                  {quickCatLoading ? "شامل ہو رہا ہے..." : "شعبہ شامل کریں"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
