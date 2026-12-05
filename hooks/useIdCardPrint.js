"use client";

import { useState } from "react";
import { getMadrasaProfile } from "@/lib/api/settings";
import { getMediaUrl } from "@/lib/apiClient";
import { getPrintThemeCss } from "@/lib/printTheme";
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

export function useIdCardPrint({ buildHtml, waitForAssets }) {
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
      const [loaded, fontDataUrl] = await Promise.all([
        loadData(),
        loadPrintFont(),
      ]);
      const profile = loaded.profile || (await getMadrasaProfile());
      const html = await buildHtml(loaded.items, profile, {
        paper,
        themeCss: getPrintThemeCss(profile),
        resolveMediaUrl: getMediaUrl,
        fontDataUrl,
      });
      if (win.closed) return;
      win.document.open();
      win.document.write(html);
      win.document.close();
      await waitForAssets(win);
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
