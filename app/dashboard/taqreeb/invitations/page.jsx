"use client";

import { useEffect, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Edit,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  Search,
  Sparkles,
  Square,
  Star,
  Trash2,
  Users,
} from "lucide-react";

import TaqreebNavHeader from "@/components/dashboard/taqreeb/TaqreebNavHeader";
import { Button } from "@/components/ui/button";
import { getMadrasaProfile } from "@/lib/api/settings";
import {
  createGuestInvitation,
  deleteGuestInvitation,
  getGuestInvitations,
  getTaqreebEvents,
  updateGuestInvitation,
} from "@/lib/taqreebApi";
import { getTaqreebInvitationsPrintHtml } from "@/lib/taqreebInvitationPrint";
import { toast } from "@/lib/toast";

const INVITATION_STATUS_MAP = {
  invited: { label: "مدعو", color: "bg-blue-500/10 text-blue-700 border-blue-500/20" },
  confirmed: { label: "تصدیق شدہ", color: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" },
  attended: { label: "شرکت کی", color: "bg-purple-500/10 text-purple-700 border-purple-500/20" },
  cancelled: { label: "معذرت", color: "bg-red-500/10 text-red-700 border-red-500/20" },
};

export default function TaqreebInvitationsPage() {
  const searchParams = useSearchParams();
  const initialEventId = searchParams.get("event") || "";

  const [events, setEvents] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [isPending, startTransition] = useTransition();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [specialFilter, setSpecialFilter] = useState("all");

  // Selection for print
  const [selectedIds, setSelectedIds] = useState([]);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState(null);
  const [formData, setFormData] = useState({
    taqreeb: "",
    guest_name: "",
    designation: "",
    organization: "",
    phone: "",
    city: "",
    seat_number: "",
    is_special_guest: false,
    status: "invited",
    notes: "",
  });

  const [refreshIndex, setRefreshIndex] = useState(0);

  function loadInvitations() {
    setRefreshIndex((prev) => prev + 1);
  }

  useEffect(() => {
    let ignore = false;
    async function loadInitial() {
      try {
        const [eventsData, profileData] = await Promise.all([
          getTaqreebEvents(),
          getMadrasaProfile().catch(() => null),
        ]);
        if (!ignore) {
          const evList = eventsData.results || eventsData || [];
          setEvents(evList);
          setProfile(profileData);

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
    loadInitial();
    return () => {
      ignore = true;
    };
  }, [refreshIndex, selectedEventId]);

  useEffect(() => {
    let ignore = false;
    async function fetchInvitations() {
      try {
        const params = {};
        if (selectedEventId) params.taqreeb = selectedEventId;
        const data = await getGuestInvitations(params);
        if (!ignore) {
          const list = data.results || data || [];
          setInvitations(list);
          setSelectedIds(list.map((inv) => inv.id));
          setLoading(false);
        }
      } catch {
        if (!ignore) {
          toast.error("خرابی", "دعوت نامے لوڈ کرنے میں مسئلہ پیش آیا۔");
          setLoading(false);
        }
      }
    }
    fetchInvitations();
    return () => {
      ignore = true;
    };
  }, [selectedEventId, refreshIndex]);

  function handleOpenCreateModal() {
    setEditingGuest(null);
    setFormData({
      taqreeb: selectedEventId || (events[0] ? String(events[0].id) : ""),
      guest_name: "",
      designation: "",
      organization: "",
      phone: "",
      city: "",
      seat_number: "",
      is_special_guest: false,
      status: "invited",
      notes: "",
    });
    setIsModalOpen(true);
  }

  function handleOpenEditModal(guest) {
    setEditingGuest(guest);
    setFormData({
      taqreeb: String(guest.taqreeb || selectedEventId),
      guest_name: guest.guest_name || "",
      designation: guest.designation || "",
      organization: guest.organization || "",
      phone: guest.phone || "",
      city: guest.city || "",
      seat_number: guest.seat_number || "",
      is_special_guest: Boolean(guest.is_special_guest),
      status: guest.status || "invited",
      notes: guest.notes || "",
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formData.taqreeb || !formData.guest_name.trim()) {
      toast.error("خالی فیلڈ", "تقریب اور مہمان کا نام درج کریں۔");
      return;
    }

    startTransition(async () => {
      try {
        const payload = {
          taqreeb: Number(formData.taqreeb),
          guest_name: formData.guest_name.trim(),
          designation: formData.designation.trim(),
          organization: formData.organization.trim(),
          phone: formData.phone.trim(),
          city: formData.city.trim(),
          seat_number: formData.seat_number.trim(),
          is_special_guest: formData.is_special_guest,
          status: formData.status,
          notes: formData.notes.trim(),
        };

        if (editingGuest) {
          await updateGuestInvitation(editingGuest.id, payload);
          toast.success("کامیابی", "مہمان کی تفصیلات تبدیل ہو گئیں۔");
        } else {
          await createGuestInvitation(payload);
          toast.success("کامیابی", "نیا مہمان کامیابی سے درج ہو گیا۔");
        }
        setIsModalOpen(false);
        loadInvitations();
      } catch (err) {
        toast.error("خرابی", err.response?.data?.message || "محفوظ نہیں ہو سکا۔");
      }
    });
  }

  async function handleDelete(guest) {
    if (!confirm(`کیا آپ واقعی "${guest.guest_name}" کا دعوت نامہ حذف کرنا چاہتے ہیں؟`)) {
      return;
    }
    try {
      await deleteGuestInvitation(guest.id);
      toast.success("حذف ہو گیا", "دعوت نامہ کامیابی سے حذف ہو گیا۔");
      loadInvitations();
    } catch {
      toast.error("خرابی", "حذف کرنے میں ناکامی ہوئی۔");
    }
  }

  async function handleStatusChange(guest, newStatus) {
    try {
      await updateGuestInvitation(guest.id, { ...guest, status: newStatus });
      toast.success("تبدیل ہو گئی", `حالت ${INVITATION_STATUS_MAP[newStatus]?.label || newStatus} کر دی گئی۔`);
      loadInvitations();
    } catch {
      toast.error("خرابی", "حالت تبدیل نہیں ہو سکی۔");
    }
  }

  function toggleSelectAll() {
    if (selectedIds.length === filteredInvitations.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredInvitations.map((inv) => inv.id));
    }
  }

  function toggleSelect(id) {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  }

  async function handlePrint(targets) {
    if (!targets || targets.length === 0) {
      toast.error("کوئی دعوت نامہ منتخب نہیں", "پرنٹ کے لیے کم از کم ایک دعوت نامہ منتخب کریں۔");
      return;
    }

    try {
      const prof = profile || (await getMadrasaProfile());
      const html = await getTaqreebInvitationsPrintHtml(targets, prof);
      const printWin = window.open("", "_blank");
      if (!printWin) {
        toast.error("پرنٹ ونڈو بلاک ہے", "براہِ کرم پاپ اپ بلاکر بند کریں۔");
        return;
      }
      printWin.document.open();
      printWin.document.write(html);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => printWin.print(), 350);
    } catch {
      toast.error("پرنٹ خرابی", "دعوت نامے پرنٹ کرنے میں مسئلہ پیش آیا۔");
    }
  }

  const filteredInvitations = invitations.filter((inv) => {
    const matchesSearch =
      (inv.guest_name && inv.guest_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (inv.designation && inv.designation.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (inv.organization && inv.organization.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (inv.city && inv.city.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (inv.invitation_number && inv.invitation_number.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
    const matchesSpecial =
      specialFilter === "all" ||
      (specialFilter === "special" && inv.is_special_guest) ||
      (specialFilter === "regular" && !inv.is_special_guest);
    return matchesSearch && matchesStatus && matchesSpecial;
  });

  const selectedGuestsToPrint = filteredInvitations.filter((inv) => selectedIds.includes(inv.id));

  return (
    <div className="space-y-6">
      <TaqreebNavHeader
        title="دعوتی کارڈز و مہمانان"
        subtitle="تقریب کے معزز مہمانوں کے دعوت نامے (Invitations) تیار اور پرنٹ کریں"
        actions={
          <div className="flex items-center gap-2">
            <Button
              onClick={() => handlePrint(selectedGuestsToPrint)}
              disabled={selectedGuestsToPrint.length === 0}
              size="sm"
              variant="outline"
              className="text-xs flex items-center gap-1.5"
            >
              <Printer className="size-4 ml-1 text-purple-600" />
              <span>دعوت نامے پرنٹ کریں ({selectedGuestsToPrint.length})</span>
            </Button>
            <Button
              onClick={handleOpenCreateModal}
              size="sm"
              className="text-xs bg-primary text-primary-foreground font-semibold"
            >
              <Plus className="size-4 ml-1.5" />
              نیا مہمان شامل کریں
            </Button>
          </div>
        }
      />

      {/* Selector and Filter Bar */}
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

          <Button
            variant="outline"
            size="sm"
            onClick={toggleSelectAll}
            className="text-xs flex items-center gap-1.5"
          >
            {selectedIds.length === filteredInvitations.length && filteredInvitations.length > 0 ? (
              <CheckSquare className="size-3.5 text-primary" />
            ) : (
              <Square className="size-3.5" />
            )}
            <span>تمام منتخب کریں</span>
          </Button>

          <div className="relative min-w-[200px] flex-1">
            <Search className="size-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="مہمان کا نام، ادارہ، شہر تلاش کریں..."
              className="w-full pl-3 pr-9 py-1.5 text-xs bg-background border border-border rounded-lg focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={specialFilter}
            onChange={(e) => setSpecialFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg focus:outline-none"
          >
            <option value="all">تمام مہمان</option>
            <option value="special">صرف مہمانانِ خصوصی</option>
            <option value="regular">عام مہمان</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg focus:outline-none"
          >
            <option value="all">تمام حالتیں</option>
            {Object.entries(INVITATION_STATUS_MAP).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Invitations Table */}
      {loading ? (
        <div className="py-16 text-center text-muted-foreground text-sm font-semibold">
          دعوت نامے لوڈ ہو رہے ہیں...
        </div>
      ) : filteredInvitations.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-border rounded-2xl bg-card">
          <Mail className="size-12 mx-auto text-muted-foreground/40 mb-3" />
          <h3 className="font-bold text-foreground text-base">کوئی مہمان درج نہیں ہے</h3>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            تقریب کے معزز مہمانوں کے نام درج کر کے دعوتی کارڈز تیار کریں۔
          </p>
          <Button onClick={handleOpenCreateModal} size="sm" className="text-xs">
            <Plus className="size-4 ml-1.5" />
            نیا مہمان شامل کریں
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-muted/60 text-muted-foreground font-bold border-b border-border">
                <tr>
                  <th className="p-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === filteredInvitations.length && filteredInvitations.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded border-border"
                    />
                  </th>
                  <th className="p-3">دعوت نمبر</th>
                  <th className="p-3">مہمان گرامی</th>
                  <th className="p-3">منصب و ادارہ</th>
                  <th className="p-3">رابطہ و شہر</th>
                  <th className="p-3">نشست</th>
                  <th className="p-3">حالت</th>
                  <th className="p-3 text-center">کارروائی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredInvitations.map((inv) => {
                  const isSelected = selectedIds.includes(inv.id);
                  const statusInfo = INVITATION_STATUS_MAP[inv.status] || INVITATION_STATUS_MAP.invited;

                  return (
                    <tr
                      key={inv.id}
                      className={`hover:bg-muted/30 transition-all ${
                        isSelected ? "bg-primary/5" : ""
                      }`}
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(inv.id)}
                          className="rounded border-border text-primary"
                        />
                      </td>
                      <td className="p-3 font-mono font-bold text-foreground whitespace-nowrap">
                        {inv.invitation_number || `INV-${inv.id}`}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {inv.is_special_guest && (
                            <Star className="size-4 text-amber-500 fill-amber-500 shrink-0" title="مہمان خصوصی" />
                          )}
                          <span className="font-bold text-foreground text-xs sm:text-sm">
                            {inv.guest_name}
                          </span>
                        </div>
                      </td>
                      <td className="p-3 text-muted-foreground">
                        <div className="font-semibold text-foreground">{inv.designation || "—"}</div>
                        {inv.organization && (
                          <div className="text-[11px] text-muted-foreground">{inv.organization}</div>
                        )}
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {inv.phone && (
                          <div className="flex items-center gap-1.5" dir="ltr">
                            <Phone className="size-3 text-emerald-600 shrink-0" />
                            <span>{inv.phone}</span>
                          </div>
                        )}
                        {inv.city && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <MapPin className="size-3 text-rose-500 shrink-0" />
                            <span>{inv.city}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        {inv.seat_number ? (
                          <span className="px-2 py-0.5 rounded-md bg-muted font-bold font-mono text-[11px]">
                            {inv.seat_number}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-[11px]">—</span>
                        )}
                      </td>
                      <td className="p-3">
                        <select
                          value={inv.status}
                          onChange={(e) => handleStatusChange(inv, e.target.value)}
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md border focus:outline-none cursor-pointer ${statusInfo.color}`}
                        >
                          {Object.entries(INVITATION_STATUS_MAP).map(([k, v]) => (
                            <option key={k} value={k}>{v.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePrint([inv])}
                            className="h-7 px-2 text-[11px] flex items-center gap-1 text-purple-700 dark:text-purple-300"
                            title="دعوت نامہ پرنٹ کریں"
                          >
                            <Printer className="size-3" />
                            <span>پرنٹ</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEditModal(inv)}
                            className="size-7 text-muted-foreground hover:text-foreground"
                            title="ترمیم"
                          >
                            <Edit className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(inv)}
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

      {/* Add / Edit Guest Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl text-right">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <h3 className="font-bold text-lg text-foreground">
                {editingGuest ? "مہمان کی تفصیلات میں ترمیم" : "نیا مہمان شامل کریں"}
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
                  مہمان کا نام <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.guest_name}
                  onChange={(e) => setFormData({ ...formData, guest_name: e.target.value })}
                  placeholder="مثال: حضرت مولانا مفتی محمد قاسم صاحب"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    عہدہ / منصب
                  </label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    placeholder="مثال: مہتمم / صدر مدرس"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    ادارہ / جامعہ
                  </label>
                  <input
                    type="text"
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                    placeholder="مثال: جامعہ اشرفیہ، لاہور"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    فون نمبر
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="0300-1234567"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    شہر
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="مثال: پشاور / سوات"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    مخصوص نشست نمبر
                  </label>
                  <input
                    type="text"
                    value={formData.seat_number}
                    onChange={(e) => setFormData({ ...formData, seat_number: e.target.value })}
                    placeholder="مثال: اسٹیج نشست A-1"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    حالت (دعوت اسٹیٹس)
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  >
                    {Object.entries(INVITATION_STATUS_MAP).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/40 border border-border">
                <input
                  type="checkbox"
                  id="special_guest_check"
                  checked={formData.is_special_guest}
                  onChange={(e) => setFormData({ ...formData, is_special_guest: e.target.checked })}
                  className="rounded border-border text-primary"
                />
                <label htmlFor="special_guest_check" className="text-xs font-bold text-foreground cursor-pointer">
                  مہمانِ خصوصی (VIP Guest)
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  اضافی نوٹس
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="مہمان کے قیام یا استقبال سے متعلق نوٹس..."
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
                  {isPending ? "محفوظ ہو رہا ہے..." : editingGuest ? "تبدیل کریں" : "شامل کریں"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
