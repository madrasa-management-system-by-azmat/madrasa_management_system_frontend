"use client";

import { useEffect, useState, useTransition } from "react";
import {
  Check,
  Edit,
  FolderPlus,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tags,
  Trash2,
} from "lucide-react";

import TaqreebNavHeader from "@/components/dashboard/taqreeb/TaqreebNavHeader";
import { Button } from "@/components/ui/button";
import {
  createDutyCategory,
  deleteDutyCategory,
  getDutyCategories,
  seedTaqreebCategories,
  updateDutyCategory,
} from "@/lib/taqreebApi";
import { toast } from "@/lib/toast";

const PRESET_COLORS = [
  { name: "فیروزی", value: "#0d9488" },
  { name: "عنبر / نارنجی", value: "#d97706" },
  { name: "سرخ", value: "#b91c1c" },
  { name: "انڈیگو", value: "#4338ca" },
  { name: "نیلا", value: "#0284c7" },
  { name: "بنفشی", value: "#7c3aed" },
  { name: "سبز", value: "#15803d" },
  { name: "سرمئی", value: "#374151" },
  { name: "گلابی", value: "#be185d" },
  { name: "گہرا نیلا", value: "#1e3a8a" },
];

export default function TaqreebCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    color: "#0d9488",
    description: "",
    sort_order: 0,
    is_active: true,
  });

  const [refreshIndex, setRefreshIndex] = useState(0);

  function loadCategories() {
    setRefreshIndex((prev) => prev + 1);
  }

  useEffect(() => {
    let isCancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        const res = await getDutyCategories();
        if (!isCancelled) {
          const list = Array.isArray(res) ? res : res?.results || [];
          setCategories(list);
        }
      } catch (err) {
        console.error("Error loading duty categories:", err);
        if (!isCancelled) {
          toast.error("ڈیوٹی شعبہ جات لوڈ کرنے میں ناکامی ہوئی۔");
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    fetchData();
    return () => {
      isCancelled = true;
    };
  }, [refreshIndex]);

  function handleOpenCreate() {
    setEditingCategory(null);
    setFormData({
      name: "",
      code: "",
      color: "#0d9488",
      description: "",
      sort_order: categories.length + 1,
      is_active: true,
    });
    setIsModalOpen(true);
  }

  function handleOpenEdit(cat) {
    setEditingCategory(cat);
    setFormData({
      name: cat.name || "",
      code: cat.code || "",
      color: cat.color || "#0d9488",
      description: cat.description || "",
      sort_order: cat.sort_order ?? 0,
      is_active: Boolean(cat.is_active),
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("ڈیوٹی شعبہ کا نام درج کرنا لازمی ہے۔");
      return;
    }

    startTransition(async () => {
      try {
        if (editingCategory) {
          await updateDutyCategory(editingCategory.id, formData);
          toast.success("ڈیوٹی شعبہ میں کامیابی سے ترمیم کر دی گئی۔");
        } else {
          await createDutyCategory(formData);
          toast.success("نیا ڈیوٹی شعبہ کامیابی سے شامل کر دیا گیا۔");
        }
        setIsModalOpen(false);
        loadCategories();
      } catch (err) {
        console.error("Error saving category:", err);
        const msg =
          err?.response?.data?.name?.[0] ||
          err?.response?.data?.error ||
          "محفوظ کرنے میں خرابی پیش آگئی۔";
        toast.error(msg);
      }
    });
  }

  async function handleDelete(cat) {
    if (cat.duties_count > 0) {
      if (
        !confirm(
          `اس شعبہ کے تحت ${cat.duties_count} افراد کو ڈیوٹیاں لگی ہوئی ہیں۔ کیا آپ واقعی اسے حذف کرنا چاہتے ہیں؟`
        )
      ) {
        return;
      }
    } else {
      if (!confirm(`کیا آپ واقعی شعبہ "${cat.name}" کو حذف کرنا چاہتے ہیں؟`)) {
        return;
      }
    }

    startTransition(async () => {
      try {
        await deleteDutyCategory(cat.id);
        toast.success("شعبہ کامیابی سے حذف کر دیا گیا۔");
        loadCategories();
      } catch (err) {
        console.error("Error deleting category:", err);
        toast.error("شعبہ حذف کرنے میں ناکامی ہوئی۔");
      }
    });
  }

  async function handleSeedDefaults() {
    if (
      !confirm(
        "کیا آپ نظام کے 9 معیاری ڈیوٹی شعبہ جات (مثلاً استقبال، انتظام طعام، نظم و ضبط، انتظام اسٹیج وغیرہ) خودکار شامل کرنا چاہتے ہیں؟"
      )
    ) {
      return;
    }

    startTransition(async () => {
      try {
        const res = await seedTaqreebCategories();
        toast.success(res?.message || "معیاری شعبہ جات شامل کر دیے گئے۔");
        loadCategories();
      } catch (err) {
        console.error("Error seeding categories:", err);
        toast.error("معیاری شعبہ جات شامل کرنے میں ناکامی ہوئی۔");
      }
    });
  }

  const filteredCategories = categories.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.code?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6" dir="rtl">
      {/* Header */}
      <TaqreebNavHeader
        title="ڈیوٹی شعبہ جات (Duty Departments)"
        subtitle="تقریبات کی ڈیوٹیوں کے مختلف شعبہ جات بنائیں، کارڈز کا رنگ منتخب کریں اور ان کی تفصیلات کا انتظام کریں"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSeedDefaults}
              disabled={isPending}
              className="gap-2 text-xs border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10"
            >
              <Sparkles className="size-4 text-amber-500" />
              معیاری شعبہ جات شامل کریں
            </Button>
            <Button
              type="button"
              onClick={handleOpenCreate}
              size="sm"
              className="gap-2 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-sm"
            >
              <Plus className="size-4" />
              نیا ڈیوٹی شعبہ
            </Button>
          </div>
        }
      />

      {/* Search & Stats Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card border border-border p-4 rounded-xl shadow-xs">
        <div className="relative w-full sm:w-96">
          <Search className="absolute right-3 top-2.5 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="شعبہ کا نام یا کوڈ تلاش کریں..."
            className="w-full pr-9 pl-4 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground self-start sm:self-auto">
          <span>
            کل شعبہ جات:{" "}
            <strong className="text-foreground">{categories.length}</strong>
          </span>
          <span className="size-1 rounded-full bg-border" />
          <span>
            فعال:{" "}
            <strong className="text-emerald-600">
              {categories.filter((c) => c.is_active).length}
            </strong>
          </span>
        </div>
      </div>

      {/* Categories Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <RefreshCw className="size-6 animate-spin text-primary" />
          <p className="text-sm">ڈیوٹی شعبہ جات لوڈ ہو رہے ہیں...</p>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="py-16 text-center bg-card border border-dashed border-border rounded-2xl p-8">
          <div className="size-14 mx-auto mb-3 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Tags className="size-7" />
          </div>
          <h3 className="text-base font-bold text-foreground mb-1">
            کوئی ڈیوٹی شعبہ موجود نہیں
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto mb-5">
            تقریب کی ڈیوٹیاں لگانے کے لیے پہلے شعبہ جات (مثلاً استقبال، انتظام طعام، نظم و ضبط وغیرہ) بنائیں۔ آپ نظام کے معیاری شعبہ جات بھی ایک کلک پر شامل کر سکتے ہیں۔
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleSeedDefaults}
              disabled={isPending}
              className="gap-2 text-xs border-amber-500/30 text-amber-700 dark:text-amber-400"
            >
              <Sparkles className="size-4 text-amber-500" />
              معیاری شعبہ جات خودکار شامل کریں
            </Button>
            <Button
              type="button"
              onClick={handleOpenCreate}
              className="gap-2 text-xs bg-primary text-primary-foreground font-bold"
            >
              <Plus className="size-4" />
              نیا شعبہ بنائیں
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCategories.map((cat) => {
            const catColor = cat.color || "#0d9488";
            return (
              <div
                key={cat.id}
                className="bg-card border border-border rounded-xl p-4 shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="size-7 rounded-lg shrink-0 flex items-center justify-center text-white shadow-xs"
                        style={{ backgroundColor: catColor }}
                      >
                        <Tags className="size-3.5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-foreground">
                          {cat.name}
                        </h4>
                        {cat.code && (
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {cat.code}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                          cat.is_active
                            ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/20"
                            : "bg-gray-500/10 text-gray-700 border-gray-500/20"
                        }`}
                      >
                        {cat.is_active ? "فعال" : "غیر فعال"}
                      </span>
                    </div>
                  </div>

                  {cat.description ? (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                      {cat.description}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground/50 italic mb-3">
                      کوئی اضافی تفصیل درج نہیں۔
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div
                      className="size-3 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: catColor }}
                    />
                    <span className="text-[11px] text-muted-foreground">
                      تفویض کردہ ڈیوٹیاں:{" "}
                      <strong className="text-foreground">
                        {cat.duties_count || 0}
                      </strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenEdit(cat)}
                      className="size-7 p-0 text-muted-foreground hover:text-foreground"
                      title="ترمیم کریں"
                    >
                      <Edit className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(cat)}
                      disabled={isPending}
                      className="size-7 p-0 text-muted-foreground hover:text-red-600"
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

      {/* Add / Edit Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl p-6 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <FolderPlus className="size-4" />
                </div>
                <h3 className="text-base font-bold text-foreground">
                  {editingCategory ? "ڈیوٹی شعبہ میں ترمیم" : "نیا ڈیوٹی شعبہ شامل کریں"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  شعبہ کا نام <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="مثال: استقبال مہمانان، انتظام طعام، نظم و ضبط"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    کوڈ (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="مثال: reception, dining, stage"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    ترتیب نمبر
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.sort_order}
                    onChange={(e) =>
                      setFormData({ ...formData, sort_order: parseInt(e.target.value, 10) || 0 })
                    }
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              {/* Color Selection */}
              <div>
                <label className="block text-xs font-bold text-foreground mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Palette className="size-3.5 text-primary" />
                    کارڈ اور بیج کا رنگ
                  </span>
                  <span
                    className="text-[10px] px-2 py-0.5 rounded font-mono text-white"
                    style={{ backgroundColor: formData.color }}
                  >
                    {formData.color}
                  </span>
                </label>

                {/* Preset Swatches */}
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {PRESET_COLORS.map((pc) => (
                    <button
                      key={pc.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, color: pc.value })}
                      title={pc.name}
                      className="size-7 rounded-lg border-2 transition-all flex items-center justify-center shrink-0 relative"
                      style={{
                        backgroundColor: pc.value,
                        borderColor: formData.color === pc.value ? "#ffffff" : "transparent",
                        outline: formData.color === pc.value ? `2px solid ${pc.value}` : "none",
                      }}
                    >
                      {formData.color === pc.value && (
                        <Check className="size-3.5 text-white stroke-[3]" />
                      )}
                    </button>
                  ))}
                </div>

                {/* Custom Color Input */}
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="size-8 rounded border border-border cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    placeholder="#0d9488"
                    className="w-32 px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg font-mono"
                  />
                  <span className="text-[11px] text-muted-foreground">
                    ڈیوٹی کارڈز اور بیجز پر اس شعبہ کا یہ رنگ ظاہر ہوگا۔
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  تفصیل و ذمہ داری
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="اس شعبہ کی ذمہ داریاں اور ہدایات..."
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-background border border-border rounded-lg focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="category_is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="rounded border-border text-primary focus:ring-primary size-4"
                />
                <label
                  htmlFor="category_is_active"
                  className="text-xs font-bold text-foreground cursor-pointer"
                >
                  یہ شعبہ فعال ہے (ڈیوٹی تفویض کے فارم میں ظاہر ہو)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                  className="text-xs"
                >
                  منسوخ
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isPending}
                  className="text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                >
                  {editingCategory ? "تبدیلیاں محفوظ کریں" : "شعبہ شامل کریں"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

