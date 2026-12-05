"use client";

import { CreditCard, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIdCardPrint } from "@/hooks/useIdCardPrint";
import { getMadrasaProfile } from "@/lib/api/settings";
import { getTeachers } from "@/lib/api/staff";
import {
  getTeacherIdCardsHtml,
  waitForTeacherCardAssets,
} from "@/lib/teacherIdCardPrint";

export function PrintSingleTeacherIdCardButton({
  teacher,
  profile,
  disabled = false,
}) {
  const { print, isPrinting } = useIdCardPrint({
    buildHtml: getTeacherIdCardsHtml,
    waitForAssets: waitForTeacherCardAssets,
  });
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={disabled || !teacher || isPrinting}
      onClick={() =>
        print(
          async () => ({
            items: [teacher],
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

export default function PrintTeacherIdCardsButton({
  teachers,
  profile,
  disabled = false,
}) {
  const { print, isPrinting } = useIdCardPrint({
    buildHtml: getTeacherIdCardsHtml,
    waitForAssets: waitForTeacherCardAssets,
  });
  return (
    <Button
      type="button"
      variant="outline"
      className="w-full sm:w-auto"
      disabled={disabled || isPrinting}
      onClick={() =>
        print(async () => {
          const [resolvedTeachers, resolvedProfile] = await Promise.all([
            teachers ? Promise.resolve(teachers) : getTeachers(),
            profile ? Promise.resolve(profile) : getMadrasaProfile(),
          ]);
          return { items: resolvedTeachers, profile: resolvedProfile };
        }, "A4")
      }
    >
      <CreditCard />
      <Printer />
      {isPrinting ? "تیار ہو رہے ہیں…" : "A4 کارڈ پرنٹ کریں"}
    </Button>
  );
}
