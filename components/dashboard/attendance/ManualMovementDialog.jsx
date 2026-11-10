"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useAppendManualAttendanceEvents } from "@/hooks/useAttendance";
import { formatMovementTime, movementSlots } from "@/lib/attendanceMovements";
import { getApiErrorMessage, toast } from "@/lib/toast";

const inputClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-3 focus:ring-ring/50";

export default function ManualMovementDialog({
  row,
  timezone,
  onClose,
  refresh,
}) {
  const [times, setTimes] = useState(Array(4 - row.event_count).fill(""));
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [needsReload, setNeedsReload] = useState(false);
  const mutation = useAppendManualAttendanceEvents();
  async function submit(event) {
    event.preventDefault();
    if (needsReload || mutation.isPending) return;
    const last = times.findLastIndex((time) => Boolean(time));
    const supplied = times.slice(0, last + 1);
    if (!reason.trim() || !supplied.length || supplied.some((time) => !time)) {
      const message =
        "وجہ اور کم از کم اگلا وقت درج کریں۔ درمیان کا وقت خالی نہیں چھوڑ سکتے۔";
      setError(message);
      toast.error("اندراج نامکمل ہے", message);
      return;
    }
    const normalized = supplied.map((time) =>
      time.length === 5 ? `${time}:00` : time,
    );
    const previous = row.event_count
      ? formatMovementTime(
          row[movementSlots[row.event_count - 1].key],
          timezone,
        )
      : null;
    if (
      normalized.some(
        (time, index) =>
          time <= (index ? normalized[index - 1] : previous || ""),
      )
    ) {
      const message = "ہر نیا وقت پچھلے اندراج کے بعد ہونا چاہیے۔";
      setError(message);
      toast.error("وقت کی ترتیب درست نہیں", message);
      return;
    }
    setError("");
    try {
      await mutation.mutateAsync({
        student: row.student,
        date: row.date,
        expected_count: row.event_count,
        times: normalized,
        reason: reason.trim(),
      });
      toast.success("دستی حرکات محفوظ ہو گئیں");
      onClose();
    } catch (failure) {
      const uncertain = !failure.response || failure.response.status >= 500;
      const message = getApiErrorMessage(failure, "حرکات محفوظ نہیں ہو سکیں۔");
      setError(message);
      setNeedsReload(failure.response?.status === 409 || uncertain);
      toast.error("اندراج محفوظ نہیں ہو سکا", message);
      refresh();
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent dir="rtl" className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>دستی داخلہ / خروج — {row.student_name}</DialogTitle>
            <DialogDescription>
              <span dir="ltr">
                {row.registration_number} · {row.date} · {timezone}
              </span>
              <br />
              صرف اگلی مسلسل حرکات شامل کریں؛ محفوظ اسکین تبدیل نہیں ہوں گے۔
              مستقبل کا وقت قابل قبول نہیں۔
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 p-5">
            {movementSlots.map((slot, index) => (
              <label key={slot.key} className="grid gap-2 text-sm">
                {slot.label}{" "}
                {index < row.event_count
                  ? "— محفوظ (صرف مطالعہ)"
                  : "— نیا وقت (باقی خالی رہ سکتے ہیں)"}
                {index < row.event_count ? (
                  <input
                    readOnly
                    value={formatMovementTime(row[slot.key], timezone)}
                    dir="ltr"
                    className={`${inputClass} bg-muted`}
                  />
                ) : (
                  <input
                    type="time"
                    step="1"
                    value={times[index - row.event_count]}
                    disabled={mutation.isPending || needsReload}
                    onChange={(event) =>
                      setTimes((current) =>
                        current.map((time, offset) =>
                          offset === index - row.event_count
                            ? event.target.value
                            : time,
                        ),
                      )
                    }
                    dir="ltr"
                    className={inputClass}
                  />
                )}
              </label>
            ))}
            <label className="grid gap-2 text-sm">
              دستی اندراج کی وجہ (لازم)
              <textarea
                required
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                disabled={mutation.isPending || needsReload}
                className={`${inputClass} h-24 py-2`}
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {needsReload && (
              <p role="alert" className="text-sm text-warning">
                ریکارڈ تبدیل ہوا ہے یا نتیجہ غیر یقینی ہے۔ یہ ونڈو بند کر کے
                تازہ ریکارڈ دوبارہ کھولیں؛ دوبارہ بھیجنے سے پہلے محفوظ حرکات
                دیکھیں۔
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending || needsReload}>
              {mutation.isPending ? "محفوظ ہو رہا ہے…" : "نئی حرکات محفوظ کریں"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={onClose}
            >
              بند کریں
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
