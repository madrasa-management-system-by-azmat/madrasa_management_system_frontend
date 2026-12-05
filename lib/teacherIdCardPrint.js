import {
  buildCardDocumentHtml,
  buildCardFieldHtml,
  buildCardFrontHtml,
  createQrDataUrl,
  escapeHtml,
  fitIdCards,
  waitForCardAssets,
} from "./idCardPrintBase.js";

export function getTeacherIdPayload(teacher) {
  const explicitId = teacher?.staff_code || teacher?.registration_number;
  if (typeof explicitId === "string" && explicitId.trim()) {
    return explicitId.trim();
  }
  if (teacher?.id !== undefined && teacher?.id !== null && String(teacher.id).trim()) {
    return `TCH-${String(teacher.id).padStart(4, "0")}`;
  }
  throw new Error("استاد کا شناختی نمبر موجود نہیں ہے۔");
}

export async function createTeacherIdQr(teacher) {
  return createQrDataUrl(getTeacherIdPayload(teacher));
}

function getTeacherEducationSummary(teacher) {
  return (
    teacher?.religious_education ||
    teacher?.modern_education ||
    teacher?.educational_details?.[0]?.degree ||
    "استاد"
  );
}

function pair(teacher, profile, qr, resolveMediaUrl) {
  const teacherId = getTeacherIdPayload(teacher);
  const logoUrl = profile?.logo
    ? escapeHtml(resolveMediaUrl(profile.logo))
    : "";
  const front = buildCardFrontHtml(profile, resolveMediaUrl, "استاد شناختی کارڈ");
  const photo = teacher.photo
    ? `<img class="photo" src="${escapeHtml(resolveMediaUrl(teacher.photo))}" alt="استاد تصویر"/>`
    : '<div class="photo photo-placeholder">تصویر</div>';
  const back = `<article class="id-card back">
    ${logoUrl ? `<img class="watermark" src="${logoUrl}" alt=""/>` : ""}
    <div class="identity-grid">
      <div class="portrait">${photo}</div>
      <div class="student-info"><h2 class="student-name">${escapeHtml(teacher.full_name)}</h2><dl>
        ${buildCardFieldHtml("شناخت", teacherId, true, "id-value")}
        ${buildCardFieldHtml("تعلیم", getTeacherEducationSummary(teacher))}
        ${buildCardFieldHtml("تخصص", teacher.specialization || "تدریس")}
      </dl></div>
      <div class="qr-panel"><img class="qr" src="${qr}" alt="Teacher ID QR"/><p class="scan-label">استاد شناخت</p></div>
    </div>
    <dl class="additional-info">
      ${buildCardFieldHtml("تقرری", teacher.hire_date, true, "dob-field")}
      ${buildCardFieldHtml("رابطہ", teacher.phone, true)}
      ${buildCardFieldHtml("CNIC", teacher.cnic || "—", true, "dob-field")}
      ${buildCardFieldHtml("رہائش", teacher.is_residential ? "رہائشی" : "غیر رہائشی")}
    </dl>
    <div class="signatures"><span class="signature">مہتمم / پرنسپل</span><span class="signature">ناظم / مجاز دستخط</span></div>
    <footer class="contact-strip">${escapeHtml([profile?.phone, profile?.email, profile?.website].filter(Boolean).join(" • ") || profile?.name || "مدرسہ")}</footer>
  </article>`;
  return `<div class="pair">${front}${back}</div>`;
}

export async function getTeacherIdCardsHtml(
  teachers,
  profile,
  {
    paper = "A4",
    themeCss = "",
    resolveMediaUrl = (url) => url,
    fontDataUrl = "",
  } = {},
) {
  if (!teachers.length) throw new Error("کوئی استاد منتخب نہیں ہے۔");
  const pairs = [];
  for (const teacher of teachers) {
    pairs.push(
      pair(teacher, profile, await createTeacherIdQr(teacher), resolveMediaUrl),
    );
  }
  return buildCardDocumentHtml({
    pairs,
    paper,
    title: "استاد شناختی کارڈ",
    themeCss,
    fontDataUrl,
  });
}

export function fitTeacherIdCards(printDocument) {
  return fitIdCards(
    printDocument,
    "استاد کی تفصیل کارڈ پر پوری نہیں آ رہی۔ تعلیمی قابلیت یا نام مختصر کریں، یا بڑے سائز کا کارڈ استعمال کریں۔",
  );
}

export async function waitForTeacherCardAssets(printWindow) {
  return waitForCardAssets(printWindow, fitTeacherIdCards);
}
