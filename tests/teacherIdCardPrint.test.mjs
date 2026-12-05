import assert from "node:assert/strict";
import { test } from "node:test";
import QRCode from "qrcode";
import {
  createTeacherIdQr,
  getTeacherIdPayload,
  getTeacherIdCardsHtml,
  fitTeacherIdCards,
} from "../lib/teacherIdCardPrint.js";

function layoutFixture(normalHeight, compactHeight) {
  let compact = false;
  const details = {
    offsetTop: 10,
    get offsetHeight() {
      return compact ? compactHeight : normalHeight;
    },
  };
  const card = {
    classList: {
      remove() {
        compact = false;
      },
      add() {
        compact = true;
      },
    },
    querySelector(selector) {
      return selector === ".additional-info" ? details : { offsetTop: 100 };
    },
  };
  return {
    document: { querySelectorAll: () => [card] },
    isCompact: () => compact,
  };
}

const teacher = {
  id: 7,
  full_name: "مولانا عبدالرحمن",
  phone: "0300 1234567",
  cnic: "15602-1234567-1",
  hire_date: "2024-03-01",
  is_residential: true,
  is_active: true,
  religious_education: "الشہادۃ العالمیہ",
  specialization: "فقہ و حدیث",
};

test("teacher card fit uses layout coordinates and compact spacing fallback", () => {
  const fitOk = layoutFixture(80, 70);
  fitTeacherIdCards(fitOk.document);
  assert.equal(fitOk.isCompact(), false);

  const fitCompact = layoutFixture(95, 85);
  fitTeacherIdCards(fitCompact.document);
  assert.equal(fitCompact.isCompact(), true);

  const overflow = layoutFixture(120, 110);
  assert.throws(() => fitTeacherIdCards(overflow.document));
});

test("teacher QR encodes formatted teacher ID or explicit code", async () => {
  assert.equal(getTeacherIdPayload(teacher), "TCH-0007");
  assert.equal(
    getTeacherIdPayload({ id: 7, staff_code: "FCL-07" }),
    "FCL-07",
  );
  const options = {
    errorCorrectionLevel: "M",
    margin: 4,
    width: 480,
    color: { dark: "#000000", light: "#ffffff" },
  };
  assert.equal(
    await createTeacherIdQr(teacher),
    await QRCode.toDataURL("TCH-0007", options),
  );
  assert.throws(() => getTeacherIdPayload({}), /شناختی نمبر/);
});

test("teacher A4 creates four pairs per sheet and A6 rotates back with XSS escaping", async () => {
  const a4Html = await getTeacherIdCardsHtml(Array(5).fill(teacher), {
    name: "مدرسہ",
  });
  assert.equal((a4Html.match(/class="sheet"/g) || []).length, 2);
  assert.equal((a4Html.match(/class="pair"/g) || []).length, 5);
  assert.equal((a4Html.match(/data:image\/png;base64,/g) || []).length, 5);
  assert.ok(a4Html.includes("85.6mm"));
  assert.ok(a4Html.includes("استاد شناختی کارڈ"));
  assert.ok(a4Html.includes("الشہادۃ العالمیہ"));
  assert.ok(a4Html.includes("فقہ و حدیث"));
  assert.ok(a4Html.includes("TCH-0007"));

  const a6Html = await getTeacherIdCardsHtml(
    [{ ...teacher, full_name: "<script>alert(1)</script>" }],
    { name: "مدرسہ" },
    { paper: "A6", fontDataUrl: "data:font/ttf;base64,TEST" },
  );
  assert.ok(a6Html.includes("size:A6 portrait"));
  assert.ok(a6Html.includes("rotate(180deg)"));
  assert.ok(!a6Html.includes("<script>"));
  assert.ok(a6Html.includes("&lt;script&gt;"));
  await assert.rejects(getTeacherIdCardsHtml([], {}));
});
