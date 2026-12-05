import {
  buildCardDocumentHtml,
  buildCardFieldHtml,
  buildCardFrontHtml,
  createQrDataUrl,
  escapeHtml,
  fitIdCards,
  waitForCardAssets as waitForBaseCardAssets,
} from "./idCardPrintBase.js";

export function getStudentIdPayload(student) {
  const id = student?.registration_number;
  if (typeof id !== "string" || !id.trim()) {
    throw new Error("طالب علم کا رجسٹریشن نمبر موجود نہیں ہے۔");
  }
  return id;
}

export async function createStudentIdQr(student) {
  return createQrDataUrl(getStudentIdPayload(student));
}

function pair(student, profile, qr, resolveMediaUrl) {
  getStudentIdPayload(student);
  const logoUrl = profile?.logo
    ? escapeHtml(resolveMediaUrl(profile.logo))
    : "";
  const front = buildCardFrontHtml(profile, resolveMediaUrl);
  const photo = student.photo
    ? `<img class="photo" src="${escapeHtml(resolveMediaUrl(student.photo))}" alt="طالب علم تصویر"/>`
    : '<div class="photo photo-placeholder">تصویر</div>';
  const back = `<article class="id-card back">
    ${logoUrl ? `<img class="watermark" src="${logoUrl}" alt=""/>` : ""}
    <div class="identity-grid">
      <div class="portrait">${photo}</div>
      <div class="student-info"><h2 class="student-name">${escapeHtml(student.full_name)}</h2><dl>
        ${buildCardFieldHtml("سرپرست", student.guardian_name)}
        ${buildCardFieldHtml("شناخت", student.registration_number, true, "id-value")}
        ${buildCardFieldHtml("جماعت", student.class_name)}
      </dl></div>
      <div class="qr-panel"><img class="qr" src="${qr}" alt="Student ID QR"/><p class="scan-label">حاضری اسکین</p></div>
    </div>
    <dl class="additional-info">
      ${buildCardFieldHtml("پیدائش", student.date_of_birth, true, "dob-field")}
      ${buildCardFieldHtml("رابطہ", student.guardian_phone || student.phone, true)}
      ${buildCardFieldHtml("پتہ", student.current_address || student.permanent_address, false, "address-field")}
    </dl>
    <div class="signatures"><span class="signature">مہتمم / پرنسپل</span><span class="signature">ناظم / مجاز دستخط</span></div>
    <footer class="contact-strip">${escapeHtml([profile?.phone, profile?.email, profile?.website].filter(Boolean).join(" • ") || profile?.name || "مدرسہ")}</footer>
  </article>`;
  return `<div class="pair">${front}${back}</div>`;
}

export async function getStudentIdCardsHtml(
  students,
  profile,
  {
    paper = "A4",
    themeCss = "",
    resolveMediaUrl = (url) => url,
    fontDataUrl = "",
  } = {},
) {
  if (!students.length) throw new Error("کوئی طالب علم منتخب نہیں ہے۔");
  const pairs = [];
  for (const student of students) {
    pairs.push(
      pair(student, profile, await createStudentIdQr(student), resolveMediaUrl),
    );
  }
  return buildCardDocumentHtml({
    pairs,
    paper,
    title: "طالب علم شناختی کارڈ",
    themeCss,
    fontDataUrl,
  });
}

export function fitStudentIdCards(printDocument) {
  return fitIdCards(
    printDocument,
    "طالب علم کی تفصیل کارڈ پر پوری نہیں آ رہی۔ پتہ یا نام مختصر کریں، یا بڑے سائز کا کارڈ استعمال کریں۔",
  );
}

export async function waitForCardAssets(printWindow) {
  return waitForBaseCardAssets(printWindow, fitStudentIdCards);
}
