"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit,
  Mail,
  MapPin,
  MoreVertical,
  PartyPopper,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";

import TaqreebNavHeader from "@/components/dashboard/taqreeb/TaqreebNavHeader";
import { Button } from "@/components/ui/button";
import {
  createTaqreebEvent,
  deleteTaqreebEvent,
  getTaqreebEvents,
  getTaqreebStats,
  seedTaqreebCategories,
  updateTaqreebEvent,
} from "@/lib/taqreebApi";
import { toast } from "@/lib/toast";

const EVENT_TYPES = [
  { value: "graduation", label: "دستار فضیلت و تقسیم اسناد", color: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20" },
  { value: "bukhari_khatm", label: "ختم بخاری شریف", color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20" },
  { value: "annual", label: "سالانہ تقریب / جلسہ", color: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20" },
  { value: "seerat", label: "سیرت النبی کانفرنس", color: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20" },
  { value: "competition", label: "مسابقہ / مقابلہ", color: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20" },
  { value: "welcome", label: "استقبالیہ تقریب", color: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20" },
  { value: "farewell", label: "الوداعی تقریب", color: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20" },
  { value: "general", label: "عام تقریب", color: "bg-gray-500/10 text-gray-700 dark:text-gray-300 border-gray-500/20" },
];

const STATUS_OPTIONS = [
  { value: "planned", label: "منصوبہ بندی", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  { value: "in_progress", label: "جاری", color: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  { value: "completed", label: "مکمل", color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
  { value: "cancelled", label: "منسوخ", color: "bg-red-500/10 text-red-600 border-red-500/20" },
];

export default function TaqreebPage() {
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    event_type: "graduation",
    status: "planned",
    event_date: new Date().toISOString().split("T")[0],
    hijri_date: "",
    start_time: "09:00",
    end_time: "13:00",
    venue: "",
    chief_guest: "",
    president: "",
    description: "",
    budget: "0",
  });

  const [refreshIndex, setRefreshIndex] = useState(0);

  function loadData() {
    setRefreshIndex((prev) => prev + 1);
  }

  useEffect(() => {
    let ignore = false;
    async function fetchData() {
      try {
        const [eventsData, statsData] = await Promise.all([
          getTaqreebEvents(),
          getTaqreebStats().catch(() => null),
        ]);
        if (!ignore) {
          setEvents(eventsData.results || eventsData || []);
          setStats(statsData);
          setLoading(false);
        }
      } catch {
        if (!ignore) {
          toast.error("خرابی", "تقریبات کا ڈیٹا لوڈ کرنے میں مسئلہ پیش آیا۔");
          setLoading(false);
        }
      }
    }
    fetchData();
    return () => {
      ignore = true;
    };
  }, [refreshIndex]);

  function handleOpenCreateModal() {
    setEditingEvent(null);
    setFormData({
      title: "",
      event_type: "graduation",
      status: "planned",
      event_date: new Date().toISOString().split("T")[0],
      hijri_date: "",
      start_time: "09:00",
      end_time: "13:00",
      venue: "",
      chief_guest: "",
      president: "",
      description: "",
      budget: "0",
    });
    setIsModalOpen(true);
  }

  function handleOpenEditModal(event) {
    setEditingEvent(event);
    setFormData({
      title: event.title || "",
      event_type: event.event_type || "general",
      status: event.status || "planned",
      event_date: event.event_date || "",
      hijri_date: event.hijri_date || "",
      start_time: event.start_time || "09:00",
      end_time: event.end_time || "13:00",
      venue: event.venue || "",
      chief_guest: event.chief_guest || "",
      president: event.president || "",
      description: event.description || "",
      budget: String(event.budget || "0"),
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formData.title.trim() || !formData.event_date) {
      toast.error("خالی فیلڈ", "براہِ کرم تقریب کا عنوان اور تاریخ درج کریں۔");
      return;
    }

    startTransition(async () => {
      try {
        if (editingEvent) {
          await updateTaqreebEvent(editingEvent.id, formData);
          toast.success("کامیابی", "تقریب کی تفصیلات کامیابی سے تبدیل ہو گئیں۔");
        } else {
          await createTaqreebEvent(formData);
          toast.success("کامیابی", "نئی تقریب کامیابی سے درج ہو گئی۔");
        }
        setIsModalOpen(false);
        loadData();
      } catch (err) {
        toast.error("خرابی", err.response?.data?.message || "محفوظ کرنے میں ناکامی ہوئی۔");
      }
    });
  }

  async function handleDelete(event) {
    if (!confirm(`کیا آپ واقعی "${event.title}" کو حذف کرنا چاہتے ہیں؟ اس سے وابستہ ڈیوٹیز بھی ختم ہو جائیں گی۔`)) {
      return;
    }
    try {
      await deleteTaqreebEvent(event.id);
      toast.success("حذف ہو گئی", "تقریب کامیابی سے حذف کر دی گئی۔");
      loadData();
    } catch {
      toast.error("خرابی", "تقریب حذف نہیں ہو سکی۔");
    }
  }

  async function handleSeedCategories() {
    try {
      const res = await seedTaqreebCategories();
      toast.success("شعبہ جات", res.message || "بنیادی ڈیوٹی شعبہ جات شامل کر دیے گئے۔");
    } catch {
      toast.error("خرابی", "ڈیوٹی شعبہ جات شامل نہیں ہو سکے۔");
    }
  }

  const filteredEvents = events.filter((ev) => {
    const matchesSearch =
      ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ev.venue && ev.venue.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (ev.chief_guest && ev.chief_guest.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "all" || ev.status === statusFilter;
    const matchesType = typeFilter === "all" || ev.event_type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <div className="space-y-6">
      <TaqreebNavHeader
        title="تقریب و تقریبات کا انتظام"
        subtitle="سالانہ جلسہ، دستار فضیلت، ختم بخاری اور دیگر تقریبات کا مکمل انتظام"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSeedCategories}
              className="text-xs"
            >
              <Sparkles className="size-3.5 ml-1.5" />
              بنیادی ڈیوٹی شعبہ جات
            </Button>
            <Button
              onClick={handleOpenCreateModal}
              size="sm"
              className="text-xs bg-primary text-primary-foreground font-semibold"
            >
              <Plus className="size-4 ml-1.5" />
              نئی تقریب بنائیں
            </Button>
          </div>
        }
      />

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold">کل تقریبات</span>
              <PartyPopper className="size-4 text-primary" />
            </div>
            <div className="text-xl sm:text-2xl font-black">{stats.total_events || 0}</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold">آئندہ تقریبات</span>
              <CalendarDays className="size-4 text-emerald-500" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-600">{stats.upcoming_events || 0}</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold">مکمل شدہ</span>
              <CheckCircle2 className="size-4 text-blue-500" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-blue-600">{stats.completed_events || 0}</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold">تفویض کردہ ڈیوٹیز</span>
              <UserCheck className="size-4 text-amber-500" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-600">{stats.total_duties || 0}</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold">مدعو مہمان</span>
              <Mail className="size-4 text-purple-500" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-purple-600">{stats.total_invitations || 0}</div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card shadow-sm">
        <div className="relative flex-1">
          <Search className="size-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="تقریب کا نام، مقام یا مہمانِ خصوصی تلاش کریں..."
            className="w-full pl-3 pr-9 py-1.5 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-background border border-border rounded-lg focus:outline-none"
          >
            <option value="all">تمام اقسام</option>
            {EVENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-background border border-border rounded-lg focus:outline-none"
          >
            <option value="all">تمام حالتیں</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="py-16 text-center text-muted-foreground text-sm font-semibold">
          تقریبات لوڈ ہو رہی ہیں...
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-border rounded-2xl bg-card">
          <PartyPopper className="size-12 mx-auto text-muted-foreground/40 mb-3" />
          <h3 className="font-bold text-foreground text-base">کوئی تقریب موجود نہیں ہے</h3>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            نئی تقریب بنا کر طلبہ اور اساتذہ کو ڈیوٹیز تفویض کریں اور دعوتی کارڈز تیار کریں۔
          </p>
          <Button onClick={handleOpenCreateModal} size="sm" className="text-xs">
            <Plus className="size-4 ml-1.5" />
            نئی تقریب شامل کریں
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEvents.map((event) => {
            const typeConfig = EVENT_TYPES.find((t) => t.value === event.event_type) || EVENT_TYPES[7];
            const statusConfig = STATUS_OPTIONS.find((s) => s.value === event.status) || STATUS_OPTIONS[0];

            return (
              <div
                key={event.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-sm hover:shadow-md transition-all relative overflow-hidden"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${typeConfig.color}`}>
                      {typeConfig.label}
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${statusConfig.color}`}>
                      {statusConfig.label}
                    </span>
                  </div>

                  <h3 className="font-bold text-foreground text-base leading-snug mb-2">
                    {event.title}
                  </h3>

                  <div className="space-y-1.5 text-xs text-muted-foreground mb-4">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="size-3.5 text-primary shrink-0" />
                      <span>{event.event_date}</span>
                      {event.hijri_date && <span className="text-[11px] opacity-75">({event.hijri_date})</span>}
                    </div>
                    {event.venue && (
                      <div className="flex items-center gap-2">
                        <MapPin className="size-3.5 text-rose-500 shrink-0" />
                        <span className="truncate">{event.venue}</span>
                      </div>
                    )}
                    {event.chief_guest && (
                      <div className="flex items-center gap-2">
                        <Users className="size-3.5 text-amber-500 shrink-0" />
                        <span className="truncate">مہمانِ خصوصی: {event.chief_guest}</span>
                      </div>
                    )}
                  </div>

                  {/* Badges Count */}
                  <div className="grid grid-cols-2 gap-2 p-2 rounded-lg bg-muted/40 border border-border text-center text-xs mb-4">
                    <div>
                      <div className="text-[10px] text-muted-foreground">تفویض کردہ ڈیوٹیز</div>
                      <div className="font-bold text-foreground mt-0.5">{event.duties_count || 0}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">دعوت نامے</div>
                      <div className="font-bold text-foreground mt-0.5">{event.invitations_count || 0}</div>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="space-y-2 pt-3 border-t border-border">
                  <div className="grid grid-cols-3 gap-1.5 text-xs font-semibold">
                    <Link
                      href={`/dashboard/taqreeb/duties?event=${event.id}`}
                      className="flex items-center justify-center gap-1 py-1.5 rounded-md bg-muted hover:bg-muted/80 text-foreground transition-all"
                    >
                      <UserCheck className="size-3.5 text-primary" />
                      <span>ڈیوٹیز</span>
                    </Link>
                    <Link
                      href={`/dashboard/taqreeb/cards?event=${event.id}`}
                      className="flex items-center justify-center gap-1 py-1.5 rounded-md bg-muted hover:bg-muted/80 text-foreground transition-all"
                    >
                      <CreditCard className="size-3.5 text-emerald-600" />
                      <span>کارڈز</span>
                    </Link>
                    <Link
                      href={`/dashboard/taqreeb/invitations?event=${event.id}`}
                      className="flex items-center justify-center gap-1 py-1.5 rounded-md bg-muted hover:bg-muted/80 text-foreground transition-all"
                    >
                      <Mail className="size-3.5 text-purple-600" />
                      <span>دعوت نامے</span>
                    </Link>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenEditModal(event)}
                      className="size-7 text-muted-foreground hover:text-foreground"
                      title="ترمیم کریں"
                    >
                      <Edit className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(event)}
                      className="size-7 text-red-600 hover:text-red-700 hover:bg-red-500/10"
                      title="حذف کریں"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl text-right">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <h3 className="font-bold text-lg text-foreground">
                {editingEvent ? "تقریب میں ترمیم" : "نئی تقریب بنائیں"}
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
                  تقریب کا عنوان <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="مثال: سالانہ تقریب دستار فضیلت و تقسیم انعامات"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    تقریب کی قسم
                  </label>
                  <select
                    value={formData.event_type}
                    onChange={(e) => setFormData({ ...formData, event_type: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    حالت (اسٹیٹس)
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    عیسوی تاریخ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.event_date}
                    onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    ہجری تاریخ (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={formData.hijri_date}
                    onChange={(e) => setFormData({ ...formData, hijri_date: e.target.value })}
                    placeholder="مثال: ۱۵ شعبان المعظم ۱۴۴۷ھ"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    شروع کا وقت
                  </label>
                  <input
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    اختتام کا وقت
                  </label>
                  <input
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    مقام / پنڈال
                  </label>
                  <input
                    type="text"
                    value={formData.venue}
                    onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    placeholder="مثال: مرکزی ہال جامعہ / پنڈال گراؤنڈ"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    تخمینہ بجٹ (روپے)
                  </label>
                  <input
                    type="number"
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    مہمانِ خصوصی
                  </label>
                  <input
                    type="text"
                    value={formData.chief_guest}
                    onChange={(e) => setFormData({ ...formData, chief_guest: e.target.value })}
                    placeholder="مثال: حضرت مولانا مفتی محمد قاسم صاحب"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    صدرِ مجلس
                  </label>
                  <input
                    type="text"
                    value={formData.president}
                    onChange={(e) => setFormData({ ...formData, president: e.target.value })}
                    placeholder="مثال: حضرت شیخ الحدیث صاحب مدظلہ"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  تفصیلات / ہدایات
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="تقریب سے متعلق کوئی اضافی ہدایات یا تفصیلات..."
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
                  {isPending ? "محفوظ ہو رہا ہے..." : editingEvent ? "تبدیل کریں" : "محفوظ کریں"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
