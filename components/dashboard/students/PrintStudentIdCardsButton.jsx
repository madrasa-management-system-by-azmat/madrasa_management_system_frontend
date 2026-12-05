"use client";

import { CreditCard, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIdCardPrint } from "@/hooks/useIdCardPrint";
import { getAllStudents } from "@/lib/api/students";
import { getMadrasaProfile } from "@/lib/api/settings";
import {
  getStudentIdCardsHtml,
  waitForCardAssets,
} from "@/lib/studentIdCardPrint";

export function PrintSingleStudentIdCardButton({
  student,
  profile,
  disabled = false,
}) {
  const { print, isPrinting } = useIdCardPrint({
    buildHtml: getStudentIdCardsHtml,
    waitForAssets: waitForCardAssets,
  });
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={disabled || isPrinting}
      onClick={() =>
        print(
          async () => ({
            items: [student],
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
  const { print, isPrinting } = useIdCardPrint({
    buildHtml: getStudentIdCardsHtml,
    waitForAssets: waitForCardAssets,
  });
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
          return { items: students, profile };
        }, "A4")
      }
    >
      <CreditCard />
      <Printer />
      {isPrinting ? "تیار ہو رہے ہیں…" : "A4 کارڈ پرنٹ کریں"}
    </Button>
  );
}
