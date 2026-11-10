import { getMediaUrl } from "@/lib/apiClient";

function escapeHtml(value) {
  return String(value ?? "—")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function money(value) {
  return Number(value || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function getStudentFeeVoucherHtml(student, feeLog, profile) {
  const outstandingBalance = Number(
    feeLog.outstanding_balance ?? feeLog.amount_due ?? 0,
  );
  const totalDue = Number(feeLog.total_due ?? feeLog.amount_due ?? 0);
  const amountPaid = Number(
    feeLog.amount_paid ?? (feeLog.is_paid ? totalDue : 0),
  );
  const isPaid = outstandingBalance === 0;
  const hasMonthlyBreakdown = "tuition_fee" in feeLog;
  const logoUrl = profile?.logo ? escapeHtml(getMediaUrl(profile.logo)) : "";
  const logo = logoUrl
    ? `<img class="logo" src="${logoUrl}" alt="" />`
    : `<div class="logo fallback">م</div>`;
  const watermark = logoUrl
    ? `<img class="watermark" src="${logoUrl}" alt="" />`
    : "";
  const address = [profile?.address, profile?.city, profile?.phone]
    .filter(Boolean)
    .join(" · ");
  const voucherNo = feeLog.receipt_number || `FEE-${feeLog.id || student.id}`;
  const billingMonth = feeLog.billing_month || feeLog.month || "—";

  return `<!doctype html><html lang="ur" dir="rtl"><head><meta charset="utf-8" /><title>فیس واؤچر - ${escapeHtml(student.registration_number)}</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&display=swap"><style>
@page {
  size: A5 portrait;
  margin: 4mm;
}
* {
  box-sizing: border-box;
}
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: #ffffff;
  color: #000000;
  font-family: "Almarai", Arial, "Noto Nastaliq Urdu", sans-serif;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.voucher {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: 198mm;
  border: 0.45mm solid #000000;
  border-radius: 1mm;
  padding: 3mm 4mm 2.5mm;
  background: #ffffff;
  color: #000000;
  page-break-inside: avoid;
  break-inside: avoid;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.voucher::before {
  content: "";
  position: absolute;
  inset: 0.8mm;
  border: 0.2mm solid #000000;
  border-radius: 0.6mm;
  pointer-events: none;
}
.watermark {
  position: absolute;
  z-index: 0;
  top: 50%;
  left: 50%;
  width: 65mm;
  height: 65mm;
  transform: translate(-50%, -50%);
  object-fit: contain;
  opacity: 0.04;
  filter: grayscale(100%);
  pointer-events: none;
}
.content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
}
.header {
  display: grid;
  grid-template-columns: 18mm 1fr 24mm;
  align-items: center;
  gap: 2.5mm;
  border-bottom: 0.4mm solid #000000;
  padding-bottom: 1.8mm;
}
.logo {
  width: 17mm;
  height: 17mm;
  border: 0.3mm solid #000000;
  border-radius: 50%;
  background: #ffffff;
  padding: 0.6mm;
  object-fit: contain;
  filter: grayscale(100%);
}
.fallback {
  display: grid;
  place-items: center;
  color: #000000;
  font-size: 8mm;
  font-weight: 800;
  border: 0.3mm solid #000000;
  border-radius: 50%;
  width: 17mm;
  height: 17mm;
}
.brand {
  text-align: center;
}
.brand h1 {
  margin: 0;
  color: #000000;
  font-size: 5.4mm;
  line-height: 1.15;
  font-weight: 900;
}
.brand p {
  margin: 0.4mm 0 0;
  color: #222222;
  font-size: 2.2mm;
  line-height: 1.2;
  font-weight: 600;
}
.brand h2 {
  display: inline-block;
  margin: 1mm 0 0;
  border: 0.35mm solid #000000;
  background: #000000;
  color: #ffffff;
  padding: 0.6mm 4mm;
  border-radius: 0.8mm;
  font-size: 3mm;
  font-weight: 800;
}
.voucher-meta {
  text-align: left;
  font-size: 2.1mm;
}
.voucher-meta span {
  display: block;
  color: #333333;
  font-weight: 700;
}
.voucher-meta strong {
  display: block;
  margin: 0.2mm 0 0.8mm;
  color: #000000;
  font-size: 3mm;
  font-weight: 900;
}
.status {
  display: inline-block !important;
  border: 0.3mm solid #000000;
  padding: 0.6mm 2.5mm;
  border-radius: 0.8mm;
  font-size: 2.4mm;
  font-weight: 800;
  text-align: center;
}
.paid {
  background: #000000;
  color: #ffffff !important;
}
.due {
  background: #ffffff;
  color: #000000 !important;
}
.student-strip {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  margin-top: 2mm;
  border: 0.3mm solid #000000;
  border-radius: 0.8mm;
  overflow: hidden;
  background: #ffffff;
}
.field {
  border-bottom: 0.2mm solid #000000;
  padding: 1.2mm 2.2mm;
}
.field:nth-child(odd) {
  border-left: 0.2mm solid #000000;
}
.field:nth-last-child(-n+2) {
  border-bottom: 0;
}
.field small {
  display: block;
  color: #333333;
  font-size: 2.4mm;
  font-weight: 700;
}
.field strong {
  display: block;
  margin-top: 0.3mm;
  color: #000000;
  font-size: 3.4mm;
  line-height: 1.15;
  font-weight: 900;
}
.section-heading {
  display: flex;
  align-items: center;
  gap: 2mm;
  margin: 2mm 0 1.2mm;
  font-size: 3.2mm;
  font-weight: 900;
  color: #000000;
}
.section-heading:after {
  content: "";
  height: 0.3mm;
  flex: 1;
  background: #000000;
}
.breakdown {
  width: 100%;
  border-collapse: collapse;
  border: 0.35mm solid #000000;
  background: #ffffff;
  font-size: 2.9mm;
}
.breakdown th, .breakdown td {
  border: 0.2mm solid #000000;
  padding: 1.1mm 2.2mm;
  text-align: right;
}
.breakdown th {
  width: 60%;
  color: #000000;
  font-weight: 700;
}
.breakdown td {
  color: #000000;
  font-weight: 900;
  text-align: left;
  font-size: 3.2mm;
}
.breakdown .grand th {
  background: #ececec;
  border-top: 0.4mm solid #000000;
  border-bottom: 0.4mm solid #000000;
  font-weight: 900;
  font-size: 3.5mm;
  color: #000000;
}
.breakdown .grand td {
  background: #ececec;
  border-top: 0.4mm solid #000000;
  border-bottom: 0.4mm solid #000000;
  font-weight: 900;
  font-size: 3.8mm;
  color: #000000;
}
.balance-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 2mm;
  border: 0.4mm solid #000000;
  border-radius: 0.8mm;
  background: #fafafa;
  padding: 1.6mm 3mm;
  color: #000000;
}
.balance-box small {
  display: block;
  font-size: 2.6mm;
  font-weight: 800;
  color: #000000;
}
.balance-box strong {
  font-size: 5.6mm;
  font-weight: 900;
  color: #000000;
}
.balance-box .badge-mark {
  font-size: 3.8mm;
  font-weight: 900;
  border: 0.35mm solid #000000;
  width: 6.8mm;
  height: 6.8mm;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #000000;
}
.instructions {
  margin-top: 1.8mm;
  border: 0.25mm dashed #000000;
  border-radius: 0.8mm;
  background: #ffffff;
  padding: 1.2mm 2.2mm;
  color: #000000;
  font-size: 2.2mm;
  line-height: 1.35;
  font-weight: 600;
  text-align: center;
}
.bottom-block {
  margin-top: auto;
}
.signatures {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16mm;
  margin-bottom: 2.5mm;
  text-align: center;
}
.signature {
  border-top: 0.35mm solid #000000;
  padding-top: 1.5mm;
  color: #000000;
  font-size: 2.8mm;
  font-weight: 800;
}
.footer {
  display: flex;
  justify-content: space-between;
  gap: 4mm;
  border-top: 0.2mm solid #444444;
  padding-top: 1.2mm;
  color: #222222;
  font-size: 2mm;
  font-weight: 600;
}
.footer span {
  max-width: 48%;
}
@media print {
  body {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
</style></head><body><main class="voucher">${watermark}<div class="content"><header class="header">${logo}<div class="brand"><h1>${escapeHtml(profile?.name || "مدرسہ")}</h1>${profile?.name_english ? `<p dir="ltr">${escapeHtml(profile.name_english)}</p>` : ""}${address ? `<p>${escapeHtml(address)}</p>` : ""}<h2>طالب علم فیس واؤچر</h2></div><div class="voucher-meta"><span>واؤچر نمبر</span><strong dir="ltr">${escapeHtml(voucherNo)}</strong><span class="status ${isPaid ? "paid" : "due"}">${isPaid ? "✓ ادا شدہ" : "واجب الادا"}</span></div></header><section class="student-strip"><div class="field"><small>طالب علم</small><strong>${escapeHtml(student.full_name)}</strong></div><div class="field"><small>والد / سرپرست</small><strong>${escapeHtml(student.guardian_name)}</strong></div><div class="field"><small>رجسٹریشن نمبر</small><strong dir="ltr">${escapeHtml(student.registration_number)}</strong></div><div class="field"><small>جماعت</small><strong>${escapeHtml(student.class_name)}</strong></div><div class="field"><small>بلنگ مہینہ</small><strong dir="ltr">${escapeHtml(billingMonth)}</strong></div><div class="field"><small>آخری تاریخ</small><strong dir="ltr">${escapeHtml(feeLog.due_date)}</strong></div></section><h3 class="section-heading">فیس کی تفصیل</h3><table class="breakdown"><tbody>${hasMonthlyBreakdown ? `<tr><th>ماہانہ ٹیوشن فیس</th><td dir="ltr">${money(feeLog.tuition_fee)}</td></tr><tr><th>ماہانہ ہاسٹل فیس</th><td dir="ltr">${money(feeLog.hostel_fee)}</td></tr><tr><th>رعایت / ڈسکاؤنٹ</th><td dir="ltr">− ${money(feeLog.discount)}</td></tr><tr><th>پچھلا بقایا</th><td dir="ltr">${money(feeLog.previous_balance)}</td></tr>` : ""}<tr class="grand"><th>کل قابلِ ادا رقم</th><td dir="ltr">${money(totalDue)}</td></tr><tr><th>وصول شدہ رقم</th><td dir="ltr">${money(amountPaid)}</td></tr><tr><th>باقی قابلِ وصول رقم</th><td dir="ltr">${money(outstandingBalance)}</td></tr></tbody></table><div class="balance-box"><div><small>${isPaid ? "فیس مکمل طور پر ادا ہو چکی ہے" : "اس واؤچر کی قابلِ وصول رقم"}</small><strong dir="ltr">${money(outstandingBalance)} روپے</strong></div><span class="badge-mark">${isPaid ? "✓" : "!"}</span></div><p class="instructions">براہِ کرم مقررہ تاریخ تک فیس جمع کروائیں اور تصدیق شدہ رسید محفوظ رکھیں۔ کمپیوٹر سے تیار کردہ یہ واؤچر مدرسہ ریکارڈ کا حصہ ہے۔</p><div class="bottom-block"><div class="signatures"><div class="signature">والد / سرپرست کے دستخط</div><div class="signature">اکاؤنٹس آفس کے دستخط و مہر</div></div><footer class="footer"><span>${escapeHtml(profile?.website || profile?.email || "")}</span><span>جاری کردہ: <b dir="ltr">${new Intl.DateTimeFormat("en-CA").format(new Date())}</b></span></footer></div></div></main></body></html>`;
}
