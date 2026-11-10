"use client";

import { useState } from "react";
import { CreditCard, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAllStudents } from "@/lib/api/students";
import { getMadrasaProfile } from "@/lib/api/settings";
import { getMediaUrl } from "@/lib/apiClient";
import { getPrintThemeCss } from "@/lib/printTheme";
import {
  getStudentIdCardsHtml,
  waitForCardAssets,
} from "@/lib/studentIdCardPrint";
import { getApiErrorMessage, toast } from "@/lib/toast";

async function loadPrintFont() {
  const response = await fetch("/api/print-font?v=alan-sans-regular-1");
  if (!response.ok)
    throw new Error("اردو فونٹ لوڈ نہیں ہو سکا۔ دوبارہ کوشش کریں۔");
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("اردو فونٹ پڑھا نہیں جا سکا۔"));
    reader.readAsDataURL(blob);
  });
}

function useCardPrint() {
  const [isPrinting, setIsPrinting] = useState(false);

  async function print(loadData, paper) {
    // Open synchronously from the click so async data/QR work cannot block popups.
    const win = window.open("", "_blank");
    if (!win) {
      toast.error("پرنٹ ونڈو نہیں کھل سکی", "Browser میں popups کی اجازت دیں۔");
      return;
    }
    win.document.write(
      '<html lang="ur" dir="rtl"><head><title>شناختی کارڈ</title></head><body><p>شناختی کارڈ تیار ہو رہے ہیں…</p></body></html>',
    );
    win.document.close();
    setIsPrinting(true);
    try {
      const [{ students, profile }, fontDataUrl] = await Promise.all([
        loadData(),
        loadPrintFont(),
      ]);
      const html = await getStudentIdCardsHtml(students, profile, {
        paper,
        themeCss: getPrintThemeCss(profile),
        resolveMediaUrl: getMediaUrl,
        fontDataUrl,
      });
      if (win.closed) return;
      win.document.open();
      win.document.write(html);
      win.document.close();
      await waitForCardAssets(win);
      if (!win.closed) {
        win.focus();
        win.print();
      }
    } catch (error) {
      if (!win.closed) win.close();
      toast.error(
        "شناختی کارڈ پرنٹ نہیں ہو سکے",
        getApiErrorMessage(error, error.message),
      );
    } finally {
      setIsPrinting(false);
    }
  }

  return { print, isPrinting };
}

export function PrintSingleStudentIdCardButton({
  student,
  profile,
  disabled = false,
}) {
  const { print, isPrinting } = useCardPrint();
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={disabled || isPrinting}
      onClick={() =>
        print(
          async () => ({
            students: [student],
            profile: profile || (await getMadrasaProfile()),
          }),
          "A6",
        )
      }
    >
      <Printer />
      {isPrinting ? "تیار ہو رہا ہے…" : "A6 کارڈ"}
    </Button>
  );
}

export default function PrintStudentIdCardsButton({
  academicClassId,
  disabled = false,
}) {
  const { print, isPrinting } = useCardPrint();
  return (
    <Button
      type="button"
      variant="outline"
      className="w-full sm:w-auto"
      disabled={disabled || !academicClassId || isPrinting}
      onClick={() =>
        print(async () => {
          const [students, profile] = await Promise.all([
            getAllStudents({ currentClass: academicClassId, status: "active" }),
            getMadrasaProfile(),
          ]);
          return { students, profile };
        }, "A4")
      }
    >
      <CreditCard />
      <Printer />
      {isPrinting ? "تیار ہو رہے ہیں…" : "A4 کارڈ پرنٹ کریں"}
    </Button>
  );
}
