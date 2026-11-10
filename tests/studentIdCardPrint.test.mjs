import assert from "node:assert/strict";
import { test } from "node:test";
import QRCode from "qrcode";
import {
  createStudentIdQr,
  getStudentIdPayload,
  getStudentIdCardsHtml,
  fitStudentIdCards,
} from "../lib/studentIdCardPrint.js";

function layoutFixture(normalHeight, compactHeight) {
  let compact = false;
  const details = {
    offsetTop: 10,
    get offsetHeight() {
      return compact ? compactHeight : normalHeight;
    },
    getBoundingClientRect() {
      throw new Error("Transformed rectangles must not be used");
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

test("rotated card fit uses layout coordinates and preserves expanded spacing", () => {
  const fixture = layoutFixture(80, 70);
  fitStudentIdCards(fixture.document);
  assert.equal(fixture.isCompact(), false);
});

test("longer cards use spacing fallback without removing information", () => {
  const fixture = layoutFixture(95, 85);
  fitStudentIdCards(fixture.document);
  assert.equal(fixture.isCompact(), true);
});

test("genuine overflow still stops printing", () => {
  const fixture = layoutFixture(120, 110);
  assert.throws(() => fitStudentIdCards(fixture.document));
});

const student = {
  registration_number: "mt-st-0001",
  full_name: "محمد عبدالرحمن",
  guardian_name: "محمد عبداللہ",
  class_name: "حفظ اول",
  halaqa_name: "حلقہ اول",
};

test("QR encodes only the exact saved registration number", async () => {
  assert.equal(getStudentIdPayload(student), "mt-st-0001");
  const options = {
    errorCorrectionLevel: "M",
    margin: 4,
    width: 480,
    color: { dark: "#000000", light: "#ffffff" },
  };
  assert.equal(
    await createStudentIdQr(student),
    await QRCode.toDataURL("mt-st-0001", options),
  );
  assert.equal(
    getStudentIdPayload({ registration_number: "M2-ST-0001" }),
    "M2-ST-0001",
  );
  assert.throws(() => getStudentIdPayload({}), /رجسٹریشن/);
});

test("A4 creates four pairs per sheet with local QR images", async () => {
  const html = await getStudentIdCardsHtml(Array(5).fill(student), {
    name: "مدرسہ",
  });
  assert.equal((html.match(/class="sheet"/g) || []).length, 2);
  assert.equal((html.match(/class="pair"/g) || []).length, 5);
  assert.equal((html.match(/data:image\/png;base64,/g) || []).length, 5);
  assert.ok(!html.includes("qrserver.com"));
  assert.ok(html.includes("font-size: 16pt"));
  assert.ok(html.includes("85.6mm"));
});

test("A6 keeps the back rotated and escapes supplied text", async () => {
  const html = await getStudentIdCardsHtml(
    [{ ...student, full_name: "<script>alert(1)</script>" }],
    {},
    { paper: "A6" },
  );
  assert.ok(html.includes("size:A6 portrait"));
  assert.ok(html.includes("rotate(180deg)"));
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  await assert.rejects(getStudentIdCardsHtml([], {}));
});

test("project font and complete student details are included", async () => {
  const html = await getStudentIdCardsHtml(
    [
      {
        ...student,
        date_of_birth: "2012-04-15",
        admission_date: "2025-08-01",
        guardian_phone: "0300 0000000",
        current_address: "محلہ اسلام آباد، سوات",
        gender: "female",
        residential_status: "resident",
      },
    ],
    { name: "مدرسہ", phone: "0946 000000" },
    { fontDataUrl: "data:font/ttf;base64,TEST" },
  );
  for (const value of [
    "2012-04-15",
    "0300 0000000",
    "0946 000000",
    "محلہ اسلام آباد، سوات",
    "@font-face",
    "data:font/ttf;base64,TEST",
  ]) {
    assert.ok(html.includes(value), value);
  }
  const front = html
    .split('<article class="id-card front">')[1]
    .split("</article>")[0];
  assert.ok(!front.includes(student.full_name));
  assert.ok(!front.includes("Student ID QR"));
  assert.ok(html.includes('font-family:"Alan Sans"'));
  assert.ok(!html.includes("Alyamama"));
  const back = html
    .split('<article class="id-card back">')[1]
    .split("</article>")[0];
  assert.ok(!back.includes("<header"));
  assert.ok(back.includes("Student ID QR"));
  assert.ok(!back.includes("رہائش"));
  assert.ok(!back.includes("داخلہ"));
  assert.ok(!back.includes("2025-08-01"));
  assert.ok(!back.includes("رہائشی"));
  assert.ok(
    html.includes(
      ".student-info, .additional-info, .student-info dt, .additional-info dt { color: #000; }",
    ),
  );
  assert.ok(!html.includes("Jameel Noori Nastaleeq"));
});
