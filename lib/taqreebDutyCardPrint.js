import QRCode from "qrcode";
import { getMediaUrl } from "@/lib/apiClient";

function escapeHtml(value) {
  return String(value ?? "—")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function chunkArray(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

export async function createDutyCardQr(duty) {
  const payload = `TAQREEB-CARD:${duty.card_number || duty.id}|${duty.duty_title || ""}|${duty.category_name || ""}`;
  try {
    return await QRCode.toDataURL(payload, {
      errorCorrectionLevel: "H",
      margin: 1,
      width: 220,
      color: { dark: "#0f172a", light: "#ffffff" },
    });
  } catch {
    return "";
  }
}

export async function getTaqreebDutyCardsPrintHtml(duties, profile, options = {}) {
  const madrasaName = profile?.name || "مدرسہ";
  const logoUrl = profile?.logo ? escapeHtml(getMediaUrl(profile.logo)) : "";

  // Options:
  // orientation: 'horizontal' | 'vertical' (default: 'horizontal')
  // paperSize: 'A4' | 'A6'
  const orientation = options.orientation || "horizontal";
  const isVertical = orientation === "vertical";
  const isA6 = options.paperSize === "A6" || (duties.length === 1 && options.paperSize !== "A4");

  const cardsWithQr = await Promise.all(
    duties.map(async (duty) => {
      const qrDataUrl = await createDutyCardQr(duty);
      const badgeColor = duty.category_color || "#1e3a8a";

      if (isVertical) {
        // ==========================================
        // VERTICAL CARD: Width = 2.125 in, Height = 3.375 in
        // ==========================================
        return `
          <div class="duty-badge-card vertical-card" dir="rtl">
            <!-- Decorative Corner Frames -->
            <div class="corner-ornament top-right"></div>
            <div class="corner-ornament top-left"></div>
            <div class="corner-ornament bottom-right"></div>
            <div class="corner-ornament bottom-left"></div>

            <div class="card-inner">
              <!-- Lanyard Slot Representation -->
              <div class="lanyard-slot"></div>

              <!-- Bismillah -->
              <div class="bismillah-text">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>

              <!-- Header with Logo and Institution Name -->
              <header class="v-header">
                <div class="v-logo-wrap">
                  ${
                    logoUrl
                      ? `<img class="v-logo" src="${logoUrl}" alt="" />`
                      : `<div class="v-logo-fallback">م</div>`
                  }
                </div>
                <h3 class="v-institution-name">${escapeHtml(madrasaName)}</h3>
                <div class="v-badge-pill">شناختی ڈیوٹی پاس | DUTY PASS</div>
                <div class="v-card-number">NO: ${escapeHtml(duty.card_number || `TQB-${duty.id}`)}</div>
              </header>

              <!-- Central Hero Ribbon -->
              <div class="v-ribbon" style="background: linear-gradient(135deg, ${badgeColor}dd, ${badgeColor}); border-color: ${badgeColor};">
                <div class="v-category-badge">${escapeHtml(duty.category_name || "ڈیوٹی شعبہ")}</div>
                <div class="v-duty-title">${escapeHtml(duty.duty_title)}</div>
              </div>

              <!-- Operational Details -->
              <div class="v-details-box">
                <div class="v-info-item">
                  <span class="v-info-lbl">مقام / پنڈال:</span>
                  <strong class="v-info-val">${escapeHtml(duty.location || "مرکزی پنڈال")}</strong>
                </div>
                <div class="v-info-item">
                  <span class="v-info-lbl">رپورٹنگ شفٹ:</span>
                  <strong class="v-info-val">${escapeHtml(duty.reporting_time || "بوقتِ ضرورت")}</strong>
                </div>
              </div>

              <!-- QR Code & Return Note -->
              <div class="v-qr-wrap">
                <div class="qr-border">
                  ${
                    qrDataUrl
                      ? `<img class="qr-image" src="${qrDataUrl}" alt="QR" />`
                      : `<div class="qr-fallback">QR</div>`
                  }
                </div>
                <div class="v-return-note">⚠️ تقریب کے بعد دفتر میں واپس جمع کروائیں۔</div>
              </div>

              <!-- Footer Signature & Seal -->
              <footer class="v-footer">
                <div class="v-sig-box">
                  <div class="v-sig-line">دستخط ناظمِ تقریب / مہرِ ادارہ</div>
                </div>
              </footer>
            </div>
          </div>
        `;
      }

      // ==========================================
      // HORIZONTAL CARD: Width = 3.375 in, Height = 2.125 in
      // ==========================================
      return `
        <div class="duty-badge-card horizontal-card" dir="rtl">
          <!-- Decorative Corner Frames -->
          <div class="corner-ornament top-right"></div>
          <div class="corner-ornament top-left"></div>
          <div class="corner-ornament bottom-right"></div>
          <div class="corner-ornament bottom-left"></div>

          <div class="card-inner">
            <!-- Header -->
            <header class="h-header">
              <div class="h-logo-wrap">
                ${
                  logoUrl
                    ? `<img class="h-logo" src="${logoUrl}" alt="" />`
                    : `<div class="h-logo-fallback">م</div>`
                }
              </div>
              <div class="h-meta">
                <div class="bismillah-small">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
                <h3 class="h-institution-name">${escapeHtml(madrasaName)}</h3>
                <div class="h-badge-type">شناختی ڈیوٹی پاس | OFFICIAL DUTY PASS</div>
              </div>
              <div class="h-card-badge">
                <span class="badge-num-label">پاس نمبر</span>
                <span class="badge-num">${escapeHtml(duty.card_number || `TQB-${duty.id}`)}</span>
              </div>
            </header>

            <!-- Duty Ribbon -->
            <div class="h-ribbon" style="background: linear-gradient(135deg, ${badgeColor}dd, ${badgeColor});">
              <div class="h-ribbon-tag">${escapeHtml(duty.category_name || "ڈیوٹی شعبہ")}</div>
              <div class="h-duty-title">${escapeHtml(duty.duty_title)}</div>
            </div>

            <!-- Body Area -->
            <div class="h-body">
              <div class="h-details-col">
                <div class="h-info-chip">
                  <span class="chip-lbl">مقام:</span>
                  <strong class="chip-val">${escapeHtml(duty.location || "مرکزی پنڈال")}</strong>
                </div>
                <div class="h-info-chip">
                  <span class="chip-lbl">وقت:</span>
                  <strong class="chip-val">${escapeHtml(duty.reporting_time || "بوقتِ ضرورت")}</strong>
                </div>
                <div class="h-notice-text">
                  * تقریب کے بعد دفتر میں واپس جمع کروائیں۔
                </div>
              </div>

              <div class="h-qr-col">
                <div class="qr-border">
                  ${
                    qrDataUrl
                      ? `<img class="qr-image" src="${qrDataUrl}" alt="QR" />`
                      : `<div class="qr-fallback">QR</div>`
                  }
                </div>
                <span class="qr-caption">تصدیقی کوڈ</span>
              </div>
            </div>

            <!-- Footer -->
            <footer class="h-footer">
              <div class="h-sec-tag">سیکیورٹی و انتظامات تقریب</div>
              <div class="h-sig-line">دستخط ناظمِ تقریب / مہرِ ادارہ</div>
            </footer>
          </div>
        </div>
      `;
    })
  );

  let pagesHtml = "";

  if (isA6) {
    // Single card centered on A6
    pagesHtml = cardsWithQr
      .map(
        (cardHtml) => `
        <div class="a6-page">
          ${cardHtml}
        </div>
      `
      )
      .join("");
  } else {
    // A4 sheet: chunks of 6 cards
    const pages = chunkArray(cardsWithQr, 6);
    pagesHtml = pages
      .map(
        (pageCards) => `
        <div class="a4-page">
          <div class="cards-grid ${isVertical ? "cards-grid-vertical" : "cards-grid-horizontal"}" dir="ltr">
            ${pageCards.join("")}
          </div>
        </div>
      `
      )
      .join("");
  }

  return `<!doctype html>
<html lang="ur" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>ڈیوٹی کارڈز - پرنٹ (${isVertical ? "عمودی / Vertical" : "افقی / Horizontal"})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&family=Amiri:wght@400;700&display=swap">
  <style>
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      margin: 0;
      padding: 0;
      background: #e2e8f0;
      color: #0f172a;
      font-family: "Almarai", "Arial", sans-serif;
    }

    /* ========================================================
       COMMON LUXURY CARD BASE (Security Guilloche & Frame)
       ======================================================== */
    .duty-badge-card {
      background: #ffffff;
      border: 0.4mm solid #1e293b;
      border-radius: 3mm;
      padding: 1.5mm;
      position: relative;
      overflow: hidden;
      box-shadow: 0 1mm 3mm rgba(0,0,0,0.1);
      page-break-inside: avoid;
      break-inside: avoid;
    }

    /* Security Background Watermark Pattern */
    .duty-badge-card::before {
      content: "";
      position: absolute;
      inset: 0;
      background-image: 
        radial-gradient(circle at 50% 50%, rgba(15, 23, 42, 0.035) 0, rgba(15, 23, 42, 0.035) 1.5mm, transparent 1.5mm),
        radial-gradient(circle at 0% 0%, rgba(197, 160, 89, 0.06) 0, transparent 40%),
        radial-gradient(circle at 100% 100%, rgba(197, 160, 89, 0.06) 0, transparent 40%);
      background-size: 5mm 5mm, 100% 100%, 100% 100%;
      pointer-events: none;
      z-index: 0;
    }

    .card-inner {
      width: 100%;
      height: 100%;
      border: 0.25mm solid #c5a059;
      border-radius: 2.2mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      background: rgba(255, 255, 255, 0.98);
      z-index: 1;
    }

    /* Corner Ornaments (Islamic/Security Certificate Style) */
    .corner-ornament {
      position: absolute;
      width: 4mm;
      height: 4mm;
      border-color: #c5a059;
      border-style: solid;
      pointer-events: none;
      z-index: 2;
    }
    .corner-ornament.top-right {
      top: 1.8mm;
      right: 1.8mm;
      border-width: 0.4mm 0.4mm 0 0;
      border-top-right-radius: 1.5mm;
    }
    .corner-ornament.top-left {
      top: 1.8mm;
      left: 1.8mm;
      border-width: 0.4mm 0 0 0.4mm;
      border-top-left-radius: 1.5mm;
    }
    .corner-ornament.bottom-right {
      bottom: 1.8mm;
      right: 1.8mm;
      border-width: 0 0.4mm 0.4mm 0;
      border-bottom-right-radius: 1.5mm;
    }
    .corner-ornament.bottom-left {
      bottom: 1.8mm;
      left: 1.8mm;
      border-width: 0 0 0.4mm 0.4mm;
      border-bottom-left-radius: 1.5mm;
    }

    .bismillah-text {
      font-family: "Amiri", "Almarai", serif;
      font-size: 1.7mm;
      color: #94a3b8;
      text-align: center;
      line-height: 1;
      margin-bottom: 0.5mm;
    }

    /* ========================================================
       1. HORIZONTAL CARD (Width: 3.375 in, Height: 2.125 in)
       ======================================================== */
    .duty-badge-card.horizontal-card {
      width: 3.375in;
      height: 2.125in;
      max-width: 3.375in;
      max-height: 2.125in;
    }

    .horizontal-card .card-inner {
      padding: 1.8mm 2.2mm 1.5mm;
    }

    .h-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2mm;
      border-bottom: 0.25mm solid #e2e8f0;
      padding-bottom: 1.2mm;
    }

    .h-logo-wrap {
      width: 8mm;
      height: 8mm;
      flex-shrink: 0;
      border-radius: 50%;
      border: 0.25mm solid #c5a059;
      padding: 0.3mm;
      background: #ffffff;
      box-shadow: 0 0.2mm 0.5mm rgba(0,0,0,0.1);
    }

    .h-logo {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: 50%;
    }

    .h-logo-fallback {
      width: 100%;
      height: 100%;
      background: #1e3a8a;
      color: #fff;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 4mm;
      font-weight: 800;
    }

    .h-meta {
      flex: 1;
      text-align: center;
      min-width: 0;
    }

    .bismillah-small {
      font-family: "Amiri", "Almarai", serif;
      font-size: 1.5mm;
      color: #94a3b8;
      line-height: 1;
      margin-bottom: 0.2mm;
    }

    .h-institution-name {
      margin: 0;
      font-size: 2.8mm;
      font-weight: 800;
      line-height: 1.15;
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .h-badge-type {
      font-size: 1.5mm;
      font-weight: 800;
      color: #b45309;
      letter-spacing: 0.2px;
      margin-top: 0.2mm;
    }

    .h-card-badge {
      flex-shrink: 0;
      text-align: center;
      background: #f8fafc;
      border: 0.25mm solid #cbd5e1;
      border-radius: 1mm;
      padding: 0.5mm 1.5mm;
    }

    .badge-num-label {
      display: block;
      font-size: 1.2mm;
      color: #64748b;
      font-weight: 700;
    }

    .badge-num {
      display: block;
      font-family: monospace;
      font-size: 2mm;
      font-weight: 800;
      color: #0f172a;
    }

    /* Horizontal Ribbon */
    .h-ribbon {
      color: #ffffff;
      text-align: center;
      border-radius: 1.5mm;
      margin: 1.2mm 0;
      padding: 1.4mm 2mm;
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.25), 0 0.8mm 1.5mm rgba(0,0,0,0.12);
      border-top: 0.25mm solid #c5a059;
      border-bottom: 0.25mm solid #c5a059;
      position: relative;
    }

    .h-ribbon-tag {
      display: inline-block;
      background: rgba(255, 255, 255, 0.95);
      color: #0f172a;
      font-size: 1.7mm;
      font-weight: 800;
      padding: 0.2mm 1.8mm;
      border-radius: 999px;
      box-shadow: 0 0.2mm 0.5mm rgba(0,0,0,0.15);
      letter-spacing: 0.1px;
    }

    .h-duty-title {
      font-size: 3.6mm;
      font-weight: 800;
      line-height: 1.15;
      margin-top: 0.4mm;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-shadow: 0 0.5mm 1mm rgba(0,0,0,0.4);
      letter-spacing: 0.2px;
    }

    .h-body {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2mm;
      flex: 1;
      min-height: 0;
    }

    .h-details-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.7mm;
    }

    .h-info-chip {
      background: #f8fafc;
      border: 0.2mm solid #e2e8f0;
      border-radius: 1mm;
      padding: 0.5mm 1.5mm;
      font-size: 2mm;
      color: #1e293b;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .chip-lbl {
      color: #64748b;
      font-weight: 700;
      margin-left: 1mm;
    }

    .chip-val {
      color: #0f172a;
      font-weight: 800;
    }

    .h-notice-text {
      font-size: 1.35mm;
      color: #991b1b;
      font-weight: 700;
      margin-top: 0.3mm;
      line-height: 1.1;
    }

    .h-qr-col {
      flex-shrink: 0;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .qr-border {
      padding: 0.4mm;
      background: #ffffff;
      border: 0.25mm solid #cbd5e1;
      border-radius: 1mm;
      box-shadow: 0 0.2mm 0.5mm rgba(0,0,0,0.06);
    }

    .qr-image {
      width: 12.5mm;
      height: 12.5mm;
      display: block;
    }

    .qr-caption {
      font-size: 1.3mm;
      font-weight: 700;
      color: #64748b;
      margin-top: 0.3mm;
    }

    .h-footer {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      border-top: 0.2mm solid #cbd5e1;
      padding-top: 0.8mm;
      margin-top: 0.4mm;
    }

    .h-sec-tag {
      font-size: 1.5mm;
      color: #64748b;
      font-weight: 700;
    }

    .h-sig-line {
      width: 28mm;
      text-align: center;
      border-top: 0.3mm solid #0f172a;
      padding-top: 0.4mm;
      font-size: 1.6mm;
      font-weight: 800;
      color: #0f172a;
    }

    /* ========================================================
       2. VERTICAL CARD (Width: 2.125 in, Height: 3.375 in)
       ======================================================== */
    .duty-badge-card.vertical-card {
      width: 2.125in;
      height: 3.375in;
      max-width: 2.125in;
      max-height: 3.375in;
    }

    .vertical-card .card-inner {
      padding: 1.8mm 2mm 1.5mm;
      text-align: center;
    }

    .lanyard-slot {
      width: 12mm;
      height: 1.5mm;
      background: #e2e8f0;
      border: 0.2mm solid #cbd5e1;
      border-radius: 1mm;
      margin: 0 auto 0.6mm;
    }

    .v-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      border-bottom: 0.25mm solid #e2e8f0;
      padding-bottom: 1.2mm;
    }

    .v-logo-wrap {
      width: 8mm;
      height: 8mm;
      border-radius: 50%;
      border: 0.25mm solid #c5a059;
      padding: 0.3mm;
      background: #ffffff;
      box-shadow: 0 0.2mm 0.5mm rgba(0,0,0,0.1);
      margin-bottom: 0.5mm;
    }

    .v-logo {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: 50%;
    }

    .v-logo-fallback {
      width: 100%;
      height: 100%;
      background: #1e3a8a;
      color: #fff;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 4.5mm;
      font-weight: 800;
    }

    .v-institution-name {
      margin: 0;
      font-size: 2.6mm;
      font-weight: 800;
      line-height: 1.15;
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }

    .v-badge-pill {
      font-size: 1.4mm;
      font-weight: 800;
      color: #b45309;
      letter-spacing: 0.2px;
      margin-top: 0.2mm;
    }

    .v-card-number {
      font-family: monospace;
      font-size: 1.8mm;
      font-weight: 800;
      background: #f1f5f9;
      border: 0.2mm solid #cbd5e1;
      border-radius: 0.8mm;
      padding: 0.2mm 1.5mm;
      color: #0f172a;
      margin-top: 0.4mm;
    }

    /* Vertical Ribbon */
    .v-ribbon {
      color: #ffffff;
      text-align: center;
      border-radius: 1.5mm;
      margin: 1.4mm 0;
      padding: 1.5mm 1.5mm;
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.25), 0 0.8mm 1.5mm rgba(0,0,0,0.12);
      border-top: 0.25mm solid #c5a059;
      border-bottom: 0.25mm solid #c5a059;
    }

    .v-category-badge {
      display: inline-block;
      background: rgba(255, 255, 255, 0.95);
      color: #0f172a;
      font-size: 1.6mm;
      font-weight: 800;
      padding: 0.2mm 1.8mm;
      border-radius: 999px;
      box-shadow: 0 0.2mm 0.5mm rgba(0,0,0,0.15);
      line-height: 1.1;
    }

    .v-duty-title {
      font-size: 3.4mm;
      font-weight: 800;
      line-height: 1.15;
      margin-top: 0.4mm;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-shadow: 0 0.5mm 1mm rgba(0,0,0,0.4);
    }

    .v-details-box {
      display: flex;
      flex-direction: column;
      gap: 0.7mm;
      text-align: right;
      padding: 1mm 1.5mm;
      background: #f8fafc;
      border: 0.2mm solid #e2e8f0;
      border-radius: 1mm;
      margin: 0.8mm 0;
    }

    .v-info-item {
      font-size: 1.9mm;
      color: #1e293b;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .v-info-lbl {
      color: #64748b;
      font-weight: 700;
      margin-left: 1mm;
    }

    .v-info-val {
      color: #0f172a;
      font-weight: 800;
    }

    .v-qr-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      margin: 0.8mm 0;
    }

    .v-qr-wrap .qr-image {
      width: 13.5mm;
      height: 13.5mm;
      margin: 0 auto;
    }

    .v-return-note {
      font-size: 1.3mm;
      color: #991b1b;
      font-weight: 700;
      margin-top: 0.4mm;
      line-height: 1.1;
    }

    .v-footer {
      border-top: 0.2mm solid #cbd5e1;
      padding-top: 0.8mm;
      display: flex;
      justify-content: center;
    }

    .v-sig-box {
      width: 28mm;
      text-align: center;
    }

    .v-sig-line {
      border-top: 0.3mm solid #0f172a;
      padding-top: 0.4mm;
      font-size: 1.5mm;
      font-weight: 800;
      color: #0f172a;
    }

    /* =========================================
       PRINT PAGES CONFIG
       ========================================= */
    ${
      isA6
        ? `
      @page {
        size: A6 portrait;
        margin: 6mm;
      }
      .a6-page {
        width: 100%;
        min-height: 130mm;
        display: flex;
        align-items: center;
        justify-content: center;
        page-break-after: always;
        break-after: page;
      }
      .a6-page:last-child {
        page-break-after: auto;
        break-after: auto;
      }
    `
        : `
      @page {
        size: A4 portrait;
        margin: 10mm 12mm;
      }
      .a4-page {
        width: 100%;
        min-height: 270mm;
        display: flex;
        justify-content: center;
        align-items: center;
        page-break-after: always;
        break-after: page;
        box-sizing: border-box;
      }
      .a4-page:last-child {
        page-break-after: auto;
        break-after: auto;
      }

      /* Horizontal: 2 columns x 3 rows (6 cards) */
      .cards-grid-horizontal {
        display: grid;
        grid-template-columns: repeat(2, 3.375in);
        grid-template-rows: repeat(3, 2.125in);
        gap: 6mm 10mm;
        justify-content: center;
        align-content: center;
      }

      /* Vertical: 3 columns x 2 rows (6 cards) */
      .cards-grid-vertical {
        display: grid;
        grid-template-columns: repeat(3, 2.125in);
        grid-template-rows: repeat(2, 3.375in);
        gap: 8mm 6mm;
        justify-content: center;
        align-content: center;
      }
    `
    }

    @media print {
      body {
        background: transparent;
      }
      .duty-badge-card {
        box-shadow: none;
      }
    }
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;
}
