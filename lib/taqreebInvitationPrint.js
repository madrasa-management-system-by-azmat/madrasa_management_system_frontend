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

export async function createInvitationQr(invitation) {
  const payload = `INVITATION:${invitation.invitation_number || invitation.id}|${invitation.guest_name || ""}|${invitation.taqreeb_title || ""}`;
  try {
    return await QRCode.toDataURL(payload, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 260,
      color: { dark: "#000000", light: "#ffffff" },
    });
  } catch {
    return "";
  }
}

export async function getTaqreebInvitationsPrintHtml(invitations, profile) {
  const madrasaName = profile?.name || "مدرسہ";
  const madrasaSub = profile?.name_english || profile?.city || "";
  const address = [profile?.address, profile?.city, profile?.phone]
    .filter(Boolean)
    .join(" · ");
  const logoUrl = profile?.logo ? escapeHtml(getMediaUrl(profile.logo)) : "";

  const cardsHtmlPromises = invitations.map(async (inv) => {
    const qrDataUrl = await createInvitationQr(inv);
    const dateFormatted = inv.taqreeb_date
      ? new Intl.DateTimeFormat("ur-PK", {
          year: "numeric",
          month: "long",
          day: "numeric",
          weekday: "long",
        }).format(new Date(inv.taqreeb_date))
      : "—";

    return `
      <div class="invitation-card">
        <div class="card-border">
          <div class="inner-frame">
            <header class="invitation-header">
              <div class="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
              <div class="header-main">
                ${logoUrl ? `<img class="logo" src="${logoUrl}" alt="" />` : `<div class="logo-fallback">م</div>`}
                <div class="madrasa-info">
                  <h1>${escapeHtml(madrasaName)}</h1>
                  ${madrasaSub ? `<h4>${escapeHtml(madrasaSub)}</h4>` : ""}
                  ${address ? `<p>${escapeHtml(address)}</p>` : ""}
                </div>
              </div>
            </header>

            <div class="invitation-badge">
              <span>دعوت نامہ</span>
            </div>

            <div class="event-title-banner">
              <h2>${escapeHtml(inv.taqreeb_title || "تقریبِ سعید")}</h2>
            </div>

            <div class="guest-salutation">
              <p class="salutation-prefix">محترم و مکرم گرامی قدر</p>
              <h3 class="guest-name">${escapeHtml(inv.guest_name)}</h3>
              ${
                inv.designation || inv.organization
                  ? `<p class="guest-org">${escapeHtml([inv.designation, inv.organization].filter(Boolean).join(" ، "))}</p>`
                  : ""
              }
              ${
                inv.city
                  ? `<p class="guest-city">مقام: ${escapeHtml(inv.city)}</p>`
                  : ""
              }
            </div>

            <p class="invitation-text">
              السلام علیکم ورحمۃ اللہ وبرکاتہ!<br/>
              آپ کی خدمت میں انتہائی مسرت اور قلبی تشکر کے ساتھ گزارش ہے کہ جامعہ ہٰذا کی بابرکت تقریب میں آپ کی باوقار شرکت ہمارے لیے باعثِ فخر و مسرت ہوگی۔ امید ہے کہ تشریف لا کر ہماری عزت افزائی فرمائیں گے۔
            </p>

            <div class="details-grid">
              <div class="detail-item">
                <span class="label">تاریخ و دن:</span>
                <span class="val">${escapeHtml(dateFormatted)} (${escapeHtml(inv.taqreeb_date)})</span>
              </div>
              ${
                inv.taqreeb_hijri_date
                  ? `<div class="detail-item"><span class="label">ہجری تاریخ:</span><span class="val">${escapeHtml(inv.taqreeb_hijri_date)}</span></div>`
                  : ""
              }
              ${
                inv.taqreeb_start_time
                  ? `<div class="detail-item"><span class="label">بوقت:</span><span class="val" dir="ltr">${escapeHtml(inv.taqreeb_start_time)}</span></div>`
                  : ""
              }
              ${
                inv.taqreeb_venue
                  ? `<div class="detail-item"><span class="label">مقام:</span><span class="val">${escapeHtml(inv.taqreeb_venue)}</span></div>`
                  : ""
              }
              ${
                inv.taqreeb_chief_guest
                  ? `<div class="detail-item"><span class="label">مہمانِ خصوصی:</span><span class="val">${escapeHtml(inv.taqreeb_chief_guest)}</span></div>`
                  : ""
              }
              ${
                inv.taqreeb_president
                  ? `<div class="detail-item"><span class="label">صدرِ مجلس:</span><span class="val">${escapeHtml(inv.taqreeb_president)}</span></div>`
                  : ""
              }
              ${
                inv.seat_number
                  ? `<div class="detail-item"><span class="label">نشست نمبر:</span><span class="val" dir="ltr">${escapeHtml(inv.seat_number)}</span></div>`
                  : ""
              }
            </div>

            <footer class="invitation-footer">
              <div class="qr-col">
                ${qrDataUrl ? `<img class="qr" src="${qrDataUrl}" alt="" />` : ""}
                <span class="inv-code">${escapeHtml(inv.invitation_number || `INV-${inv.id}`)}</span>
              </div>
              <div class="host-col">
                <p class="host-title">العارض</p>
                <p class="host-name">اہتمام و جملہ اساتذہ و اراکین ${escapeHtml(madrasaName)}</p>
                <p class="host-contact">رابطہ: ${escapeHtml(profile?.phone || "—")}</p>
              </div>
            </footer>
          </div>
        </div>
      </div>
    `;
  });

  const cardsHtml = (await Promise.all(cardsHtmlPromises)).join("");

  return `<!doctype html>
<html lang="ur" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>دعوتی کارڈز - تقریب</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&family=Amiri:wght@700&display=swap">
  <style>
    @page {
      size: A4 portrait;
      margin: 8mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      background: #f1f5f9;
      color: #111;
      font-family: "Almarai", Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .cards-container {
      display: flex;
      flex-direction: column;
      gap: 12mm;
      align-items: center;
      padding: 4mm 0;
    }
    .invitation-card {
      width: 190mm;
      min-height: 130mm;
      border: 0.6mm solid #1e3a8a;
      border-radius: 3mm;
      background: #ffffff;
      padding: 3mm;
      break-inside: avoid;
      page-break-inside: avoid;
      box-shadow: 0 2mm 6mm rgba(0,0,0,0.06);
    }
    .card-border {
      border: 0.3mm dashed #c99b3c;
      border-radius: 2mm;
      padding: 3mm;
      height: 100%;
    }
    .inner-frame {
      border: 0.2mm solid #cbd5e1;
      border-radius: 1.5mm;
      padding: 3.5mm 5mm;
      display: flex;
      flex-direction: column;
    }
    .bismillah {
      text-align: center;
      font-family: "Amiri", "Noto Naskh Arabic", serif;
      font-size: 5mm;
      font-weight: 700;
      color: #1e3a8a;
      margin-bottom: 2mm;
    }
    .header-main {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4mm;
      border-bottom: 0.35mm solid #1e3a8a;
      padding-bottom: 2.5mm;
    }
    .logo {
      width: 16mm;
      height: 16mm;
      object-fit: contain;
      border: 0.3mm solid #c99b3c;
      border-radius: 50%;
      padding: 0.6mm;
    }
    .logo-fallback {
      width: 16mm;
      height: 16mm;
      border: 0.3mm solid #c99b3c;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: 8mm;
      color: #1e3a8a;
    }
    .madrasa-info {
      text-align: center;
    }
    .madrasa-info h1 {
      margin: 0;
      font-size: 5.5mm;
      font-weight: 900;
      color: #0f172a;
      line-height: 1.15;
    }
    .madrasa-info h4 {
      margin: 0.5mm 0 0;
      font-size: 2.4mm;
      color: #475569;
      font-weight: 600;
    }
    .madrasa-info p {
      margin: 0.5mm 0 0;
      font-size: 2.2mm;
      color: #64748b;
    }
    .invitation-badge {
      text-align: center;
      margin: 2.5mm 0 1mm;
    }
    .invitation-badge span {
      background: #c99b3c;
      color: #ffffff;
      padding: 0.8mm 6mm;
      border-radius: 99px;
      font-size: 3mm;
      font-weight: 800;
      letter-spacing: 0.3px;
    }
    .event-title-banner {
      text-align: center;
      margin: 1.5mm 0 2mm;
    }
    .event-title-banner h2 {
      margin: 0;
      font-size: 5mm;
      font-weight: 900;
      color: #1e3a8a;
      line-height: 1.2;
    }
    .guest-salutation {
      background: #f8fafc;
      border: 0.25mm solid #e2e8f0;
      border-radius: 1.5mm;
      padding: 2.5mm 4mm;
      text-align: center;
      margin-top: 1.5mm;
    }
    .salutation-prefix {
      margin: 0;
      font-size: 2.3mm;
      color: #64748b;
      font-weight: 600;
    }
    .guest-name {
      margin: 0.5mm 0 0;
      font-size: 4.5mm;
      font-weight: 900;
      color: #0f172a;
    }
    .guest-org, .guest-city {
      margin: 0.5mm 0 0;
      font-size: 2.4mm;
      color: #334155;
      font-weight: 600;
    }
    .invitation-text {
      text-align: center;
      font-size: 2.6mm;
      line-height: 1.6;
      color: #334155;
      margin: 2.5mm auto;
      max-width: 170mm;
    }
    .details-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1.8mm 4mm;
      background: #fdfdfd;
      border: 0.3mm solid #cbd5e1;
      border-radius: 1.5mm;
      padding: 2.5mm 4mm;
      margin-top: 1.5mm;
    }
    .detail-item {
      display: flex;
      gap: 2mm;
      font-size: 2.6mm;
    }
    .detail-item .label {
      font-weight: 700;
      color: #1e3a8a;
      min-width: 22mm;
    }
    .detail-item .val {
      font-weight: 800;
      color: #0f172a;
    }
    .invitation-footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 3.5mm;
      border-top: 0.3mm solid #1e3a8a;
      padding-top: 2mm;
    }
    .qr-col {
      text-align: center;
    }
    .qr {
      width: 18mm;
      height: 18mm;
      display: block;
      margin: 0 auto;
    }
    .inv-code {
      display: block;
      font-size: 2.1mm;
      font-family: monospace;
      font-weight: 800;
      margin-top: 0.5mm;
      color: #1e3a8a;
    }
    .host-col {
      text-align: left;
    }
    .host-title {
      margin: 0;
      font-size: 2.5mm;
      font-weight: 800;
      color: #c99b3c;
    }
    .host-name {
      margin: 0.5mm 0 0;
      font-size: 2.8mm;
      font-weight: 800;
      color: #0f172a;
    }
    .host-contact {
      margin: 0.5mm 0 0;
      font-size: 2.2mm;
      color: #64748b;
    }
    @media print {
      body {
        background: transparent;
      }
      .invitation-card {
        box-shadow: none;
      }
    }
  </style>
</head>
<body>
  <div class="cards-container">
    ${cardsHtml}
  </div>
</body>
</html>`;
}

