"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckSquare,
  CreditCard,
  Filter,
  MapPin,
  Printer,
  QrCode,
  Square,
  UserCheck,
} from "lucide-react";

import TaqreebNavHeader from "@/components/dashboard/taqreeb/TaqreebNavHeader";
import { Button } from "@/components/ui/button";
import { getMediaUrl } from "@/lib/apiClient";
import { getMadrasaProfile } from "@/lib/api/settings";
import {
  getDutyAssignments,
  getDutyCategories,
  getTaqreebEvents,
} from "@/lib/taqreebApi";
import { getTaqreebDutyCardsPrintHtml } from "@/lib/taqreebDutyCardPrint";
import { toast } from "@/lib/toast";

export default function TaqreebCardsPage() {
  const searchParams = useSearchParams();
  const initialEventId = searchParams.get("event") || "";

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [duties, setDuties] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);

  // Filters
  const [assigneeTypeFilter, setAssigneeTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Selected for printing
  const [selectedDutyIds, setSelectedDutyIds] = useState([]);

  // Card orientation: "horizontal" (3.375" x 2.125") or "vertical" (2.125" x 3.375")
  const [cardOrientation, setCardOrientation] = useState("horizontal");

  const [refreshIndex, setRefreshIndex] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadInitial() {
      try {
        const [eventsData, categoriesData, profileData] = await Promise.all([
          getTaqreebEvents(),
          getDutyCategories(),
          getMadrasaProfile().catch(() => null),
        ]);
        if (!ignore) {
          const evList = eventsData.results || eventsData || [];
          setEvents(evList);
          setCategories(categoriesData.results || categoriesData || []);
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
    async function fetchDuties() {
      try {
        const params = {};
        if (selectedEventId) params.taqreeb = selectedEventId;
        const data = await getDutyAssignments(params);
        if (!ignore) {
          const list = data.results || data || [];
          setDuties(list);
          setSelectedDutyIds(list.map((d) => d.id));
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

  const filteredDuties = duties.filter((d) => {
    const matchesType = assigneeTypeFilter === "all" || d.assignee_type === assigneeTypeFilter;
    const matchesCategory = categoryFilter === "all" || String(d.duty_category) === categoryFilter;
    return matchesType && matchesCategory;
  });

  function toggleSelectAll() {
    if (selectedDutyIds.length === filteredDuties.length) {
      setSelectedDutyIds([]);
    } else {
      setSelectedDutyIds(filteredDuties.map((d) => d.id));
    }
  }

  function toggleSelect(id) {
    if (selectedDutyIds.includes(id)) {
      setSelectedDutyIds(selectedDutyIds.filter((item) => item !== id));
    } else {
      setSelectedDutyIds([...selectedDutyIds, id]);
    }
  }

  async function handlePrint(targets, paperSize = "A4", orientation = cardOrientation) {
    if (!targets || targets.length === 0) {
      toast.error("کوئی کارڈ منتخب نہیں", "پرنٹ کے لیے کم از کم ایک کارڈ منتخب کریں۔");
      return;
    }

    try {
      const prof = profile || (await getMadrasaProfile());
      const html = await getTaqreebDutyCardsPrintHtml(targets, prof, {
        paperSize,
        orientation,
      });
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
      toast.error("پرنٹ خرابی", "کارڈز پرنٹ کرنے میں مسئلہ پیش آیا۔");
    }
  }

  const selectedDutiesToPrint = filteredDuties.filter((d) => selectedDutyIds.includes(d.id));

  return (
    <div className="space-y-6">
      <TaqreebNavHeader
        title="ڈیوٹی شناختی کارڈز (Duty Badges)"
        subtitle="دوبارہ قابلِ استعمال شناختی کارڈز — افقی یا عمودی رخ کا انتخاب، A4 پر 6 کارڈز اور A6 پر سنگل کارڈ پرنٹ کریں"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => handlePrint(selectedDutiesToPrint, "A4", cardOrientation)}
              disabled={selectedDutiesToPrint.length === 0}
              size="sm"
              className="text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="size-4 ml-1" />
              <span>
                A4 پرنٹ ({selectedDutiesToPrint.length} کارڈز — 6 فی صفحہ [
                {cardOrientation === "vertical" ? "عمودی" : "افقی"}])
              </span>
            </Button>
            {selectedDutiesToPrint.length === 1 && (
              <Button
                variant="outline"
                onClick={() => handlePrint(selectedDutiesToPrint, "A6", cardOrientation)}
                size="sm"
                className="text-xs flex items-center gap-1.5 border-primary/30 text-primary"
              >
                <Printer className="size-4 ml-1" />
                <span>A6 سنگل کارڈ پرنٹ</span>
              </Button>
            )}
          </div>
        }
      />

      {/* Control / Filter Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 min-w-[220px]">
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
            {selectedDutyIds.length === filteredDuties.length && filteredDuties.length > 0 ? (
              <CheckSquare className="size-3.5 text-primary" />
            ) : (
              <Square className="size-3.5" />
            )}
            <span>تمام منتخب کریں</span>
          </Button>

          {/* Orientation Toggle: Horizontal vs Vertical */}
          <div className="flex items-center bg-muted/70 p-1 rounded-lg border border-border">
            <button
              type="button"
              onClick={() => setCardOrientation("horizontal")}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-all flex items-center gap-1.5 ${
                cardOrientation === "horizontal"
                  ? "bg-background text-primary shadow-xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>افقی (Horizontal)</span>
              <span className="text-[10px] font-mono opacity-75">3.375&quot; × 2.125&quot;</span>
            </button>
            <button
              type="button"
              onClick={() => setCardOrientation("vertical")}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-all flex items-center gap-1.5 ${
                cardOrientation === "vertical"
                  ? "bg-background text-primary shadow-xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>عمودی (Vertical)</span>
              <span className="text-[10px] font-mono opacity-75">2.125&quot; × 3.375&quot;</span>
            </button>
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
            <option value="all">تمام شعبہ جات</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Cards Grid Preview */}
      {loading ? (
        <div className="py-16 text-center text-muted-foreground text-sm font-semibold">
          کارڈز لوڈ ہو رہے ہیں...
        </div>
      ) : filteredDuties.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-border rounded-2xl bg-card">
          <CreditCard className="size-12 mx-auto text-muted-foreground/40 mb-3" />
          <h3 className="font-bold text-foreground text-base">کوئی ڈیوٹی کارڈ دستیاب نہیں</h3>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            پہلے &quot;ڈیوٹی تفویض&quot; کے صفحے پر جا کر افراد کو ڈیوٹیز تفویض کریں۔
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredDuties.map((duty) => {
            const isSelected = selectedDutyIds.includes(duty.id);
            const photoUrl = duty.assignee_photo ? getMediaUrl(duty.assignee_photo) : null;
            const badgeColor = duty.category_color || "#1e3a8a";

            return (
              <div
                key={duty.id}
                className={`flex flex-col justify-between rounded-2xl border transition-all p-3.5 bg-card relative shadow-sm ${
                  isSelected ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-border/80"
                }`}
              >
                {/* Select Checkbox */}
                <button
                  type="button"
                  onClick={() => toggleSelect(duty.id)}
                  className="absolute top-3 left-3 size-6 rounded-md flex items-center justify-center bg-background border border-border z-10 hover:bg-muted"
                >
                  {isSelected ? (
                    <CheckSquare className="size-4 text-primary fill-primary/10" />
                  ) : (
                    <Square className="size-4 text-muted-foreground" />
                  )}
                </button>

                {/* Reusable Badge Visual Representation */}
                {cardOrientation === "vertical" ? (
                  /* Vertical Card (2.125" x 3.375") */
                  <div className="border-2 border-amber-500/40 rounded-xl p-3 bg-card text-center relative overflow-hidden shadow-sm max-w-[240px] mx-auto w-full ring-1 ring-border">
                    {/* Corner accents */}
                    <div className="absolute top-1 right-1 size-2 border-t-2 border-r-2 border-amber-500 rounded-tr" />
                    <div className="absolute top-1 left-1 size-2 border-t-2 border-l-2 border-amber-500 rounded-tl" />
                    <div className="absolute bottom-1 right-1 size-2 border-b-2 border-r-2 border-amber-500 rounded-br" />
                    <div className="absolute bottom-1 left-1 size-2 border-b-2 border-l-2 border-amber-500 rounded-bl" />

                    {/* Lanyard slot */}
                    <div className="w-10 h-1 bg-muted border border-border rounded-full mx-auto mb-1.5" />

                    <div className="text-[9px] text-muted-foreground/80 font-serif mb-1">
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </div>

                    {/* Top Bar: Madrasa Info & Serial */}
                    <div className="flex flex-col items-center gap-0.5 pb-2 border-b border-border/80">
                      <span className="font-bold text-foreground text-xs line-clamp-1">
                        {profile?.name || "مدرسہ"}
                      </span>
                      <span className="text-[9px] font-bold text-amber-700 dark:text-amber-400 tracking-wider">
                        شناختی ڈیوٹی پاس | DUTY PASS
                      </span>
                      <span className="font-mono text-[9px] font-bold px-1.5 py-0.2 rounded bg-muted text-foreground border border-border mt-0.5">
                        NO: {duty.card_number || `TQB-${duty.id}`}
                      </span>
                    </div>

                    {/* Duty Ribbon */}
                    <div
                      className="py-1.5 px-2 rounded-lg text-white font-bold text-xs shadow-xs my-2 flex flex-col items-center border-y border-amber-400/60"
                      style={{
                        background: `linear-gradient(135deg, ${badgeColor}ee, ${badgeColor})`,
                      }}
                    >
                      <span className="text-[9.5px] font-extrabold bg-white/95 text-slate-900 px-2 py-0.5 rounded-full shadow-2xs mb-0.5">
                        {duty.category_name || "ڈیوٹی شعبہ"}
                      </span>
                      <span className="text-sm font-black leading-tight drop-shadow-xs">
                        {duty.duty_title}
                      </span>
                    </div>

                    {/* Details Stack */}
                    <div className="space-y-1 text-[10px] text-right py-1.5 px-2 rounded-lg bg-muted/40 border border-border/60 my-1">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[9px]">مقام / پنڈال:</span>
                        <strong className="text-foreground">{duty.location || "مرکزی پنڈال"}</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[9px]">رپورٹنگ وقت:</span>
                        <strong className="text-foreground">{duty.reporting_time || "بوقتِ ضرورت"}</strong>
                      </div>
                    </div>

                    {/* QR & Notice */}
                    <div className="flex flex-col items-center justify-center my-1.5">
                      <div className="p-1 bg-white rounded-md border border-border shadow-2xs">
                        <QrCode className="size-8 text-slate-900" />
                      </div>
                      <span className="text-red-700 dark:text-red-400 font-bold text-[8px] mt-1">
                        * تقریب کے بعد دفتر میں جمع کروائیں
                      </span>
                    </div>

                    {/* Signature */}
                    <div className="pt-1 border-t border-border/80 text-center">
                      <span className="text-[8.5px] font-bold text-foreground">
                        دستخط ناظمِ تقریب / مہر
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Horizontal Card (3.375" x 2.125") */
                  <div className="border-2 border-amber-500/40 rounded-xl p-3 bg-card text-center relative overflow-hidden shadow-sm ring-1 ring-border">
                    {/* Corner accents */}
                    <div className="absolute top-1 right-1 size-2 border-t-2 border-r-2 border-amber-500 rounded-tr" />
                    <div className="absolute top-1 left-1 size-2 border-t-2 border-l-2 border-amber-500 rounded-tl" />
                    <div className="absolute bottom-1 right-1 size-2 border-b-2 border-r-2 border-amber-500 rounded-br" />
                    <div className="absolute bottom-1 left-1 size-2 border-b-2 border-l-2 border-amber-500 rounded-bl" />

                    {/* Header */}
                    <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-border/80">
                      <div className="text-right flex-1 min-w-0">
                        <div className="text-[8px] text-muted-foreground/80 font-serif leading-none">
                          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                        </div>
                        <span className="font-bold text-foreground text-xs line-clamp-1">
                          {profile?.name || "مدرسہ"}
                        </span>
                        <span className="text-[8.5px] font-bold text-amber-700 dark:text-amber-400 tracking-wider block">
                          شناختی ڈیوٹی پاس | DUTY PASS
                        </span>
                      </div>
                      <div className="bg-muted px-2 py-1 rounded border border-border shrink-0 text-center">
                        <span className="text-[7.5px] text-muted-foreground block font-bold leading-none">پاس نمبر</span>
                        <span className="font-mono text-[9px] font-bold text-foreground">
                          {duty.card_number || `TQB-${duty.id}`}
                        </span>
                      </div>
                    </div>

                    {/* Duty Ribbon */}
                    <div
                      className="py-1 px-2 rounded-lg text-white font-bold text-xs shadow-xs my-2 flex flex-col items-center border-y border-amber-400/60"
                      style={{
                        background: `linear-gradient(135deg, ${badgeColor}ee, ${badgeColor})`,
                      }}
                    >
                      <span className="text-[9px] font-extrabold bg-white/95 text-slate-900 px-2 py-0.2 rounded-full shadow-2xs mb-0.5">
                        {duty.category_name || "ڈیوٹی شعبہ"}
                      </span>
                      <span className="text-sm font-black leading-tight drop-shadow-xs">
                        {duty.duty_title}
                      </span>
                    </div>

                    {/* Details Grid & QR */}
                    <div className="flex items-center justify-between gap-2 text-right">
                      <div className="flex-1 space-y-1 text-[10px] bg-muted/40 p-1.5 rounded-lg border border-border/60">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-muted-foreground text-[9px]">مقام:</span>
                          <strong className="text-foreground line-clamp-1">{duty.location || "مرکزی پنڈال"}</strong>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-muted-foreground text-[9px]">وقت:</span>
                          <strong className="text-foreground line-clamp-1">{duty.reporting_time || "بوقتِ ضرورت"}</strong>
                        </div>
                        <span className="text-red-700 dark:text-red-400 font-bold text-[8px] block mt-0.5 text-center">
                          * تقریب کے بعد کارڈ دفتر میں واپس جمع کروائیں۔
                        </span>
                      </div>

                      <div className="p-1 bg-white rounded border border-border shadow-2xs shrink-0 flex flex-col items-center">
                        <QrCode className="size-8 text-slate-900" />
                        <span className="text-[7px] text-slate-600 font-bold">تصدیق</span>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-2 pt-1 border-t border-border/80 text-[8.5px]">
                      <span className="text-muted-foreground font-semibold">سیکیورٹی و انتظامات</span>
                      <span className="font-bold text-foreground">دستخط ناظمِ تقریب / مہر</span>
                    </div>
                  </div>
                )}

                {/* Print Buttons */}
                <div className="mt-3 pt-2 border-t border-border flex items-center justify-between gap-1.5">
                  <span className="text-[9px] text-muted-foreground font-mono">
                    {cardOrientation === "vertical" ? '2.125" × 3.375"' : '3.375" × 2.125"'}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePrint([duty], "A6", cardOrientation)}
                      className="h-7 px-2 text-[11px] flex items-center gap-1 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 hover:bg-emerald-500/10"
                      title="سنگل کارڈ کو A6 پیپر پر پرنٹ کریں"
                    >
                      <Printer className="size-3" />
                      <span>A6 پرنٹ</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handlePrint([duty], "A4", cardOrientation)}
                      className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                      title="A4 شیٹ پر پرنٹ کریں"
                    >
                      <span>A4</span>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
