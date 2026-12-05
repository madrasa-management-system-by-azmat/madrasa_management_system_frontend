import QRCode from "qrcode";

export const escapeHtml = (value) =>
  String(value ?? "—")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

export async function createQrDataUrl(payload) {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 4,
    width: 480,
    // Fixed black/white is intentional for scanner contrast, not brand styling.
    color: { dark: "#000000", light: "#ffffff" },
  });
}

export const baseCardCss = `
  * { box-sizing: border-box; }
  body { margin: 0; background: white; color: var(--print-sidebar); font-family: "Alan Sans", sans-serif; font-weight: 400; }
  .id-card { position: relative; isolation: isolate; flex: none; width: 85.6mm; height: 54mm; border: .25mm solid var(--print-primary-border); border-radius: 3mm; background: linear-gradient(135deg, white, var(--print-primary-softer)); direction: rtl; break-inside: avoid; }
  .front { display: flex; align-items: center; justify-content: center; flex-direction: column; padding: 6mm; text-align: center; overflow: hidden; }
  .front::before { content: ""; position: absolute; inset: 2mm; border: .2mm solid var(--print-primary-border); border-radius: 2.2mm; pointer-events: none; }
  .corner { position: absolute; width: 37mm; height: 37mm; border-radius: 50%; z-index: -1; background: color-mix(in srgb, var(--print-primary) 16%, transparent); }
  .corner-top { top: -14mm; right: -10mm; }
  .corner-bottom { bottom: -17mm; left: -9mm; background: color-mix(in srgb, var(--print-sidebar) 12%, transparent); }
  .brand-logo { width: 24mm; height: 24mm; object-fit: contain; }
  .brand-placeholder { display: grid; place-items: center; border: .3mm solid var(--print-primary-border); border-radius: 50%; color: var(--print-primary); font-size: 32pt; }
  .brand-name { margin: 3mm 0 0; max-width: 72mm; font-size: 21pt; line-height: 1.3; font-weight: 400; overflow-wrap: anywhere; }
  .brand-english { margin: 1mm 0 0; font-size: 9pt; line-height: 1.25; letter-spacing: .2mm; }
  .role-badge { margin: 1.5mm 0 0; padding: .4mm 2.8mm; border-radius: 999px; border: .2mm solid var(--print-primary-border); background: var(--print-primary-soft); color: var(--print-primary); font-size: 7.5pt; line-height: 1.2; }
  .back { padding: 2mm 2.5mm 5mm; }
  .watermark { position: absolute; width: 34mm; height: 34mm; object-fit: contain; left: 26mm; top: 13mm; opacity: .045; z-index: -1; }
  .identity-grid { display: grid; grid-template-columns: 15mm minmax(0, 1fr) 18mm; gap: 1.5mm; padding-top: 1mm; direction: ltr; align-items: start; }
  .portrait { width: 15mm; height: 20mm; border-radius: 1.5mm; padding: .5mm; border: .25mm solid var(--print-primary-border); background: white; }
  .photo { width: 100%; height: 100%; border-radius: 1mm; object-fit: cover; }
  .photo-placeholder { display: grid; place-items: center; font-size: 10pt; background: var(--print-primary-soft); }
  .student-info { min-width: 0; direction: rtl; }
  .student-name { margin: 0 0 .8mm; padding-bottom: .6mm; border-bottom: .35mm solid var(--print-primary-border); font-size: 16pt; line-height: 1.15; font-weight: 400; overflow-wrap: anywhere; }
  dl { margin: 0; }
  .field { display: grid; grid-template-columns: 12mm minmax(0, 1fr); gap: 1.5mm; font-size: 10pt; line-height: 1.3; margin-bottom: .7mm; }
  dt { color: var(--print-sidebar-muted); font-size: 9pt; }
  /* Holder information must print in black regardless of tenant branding. */
  .student-info, .additional-info, .student-info dt, .additional-info dt { color: #000; }
  dd { margin: 0; overflow-wrap: anywhere; }
  .latin { font-size: 8pt; line-height: 1.25; direction: ltr; text-align: right; white-space: nowrap; }
  .id-value { font-weight: 700; }
  .address-field { margin-top: .5mm; }
  .additional-info { display: grid; grid-template-columns: 1fr 1fr; gap: .8mm 2mm; margin-top: 1mm; }
  .additional-info .field { grid-template-columns: 8mm minmax(0, 1fr); column-gap: 1mm; margin: 0; font-size: 9pt; }
  .additional-info .dob-field { grid-template-columns: max-content minmax(0, 1fr); column-gap: 2mm; }
  .additional-info .address-field { grid-column: 1 / -1; }
  /* Keep font sizes and QR dimensions unchanged when a longer record needs room. */
  .back.compact-spacing .field { margin-bottom: .35mm; }
  .back.compact-spacing .additional-info { gap: .4mm 2mm; margin-top: .5mm; }
  .back.compact-spacing .additional-info .field { margin: 0; }
  .qr-panel { min-width: 0; direction: rtl; background: white; border: .5mm solid var(--print-primary); border-radius: 2mm; padding: 1mm; text-align: center; }
  .qr { width: 100%; max-width: 16.4mm; height: auto; aspect-ratio: 1; display: block; margin: 0 auto .5mm; image-rendering: pixelated; }
  .scan-label { margin: 0 0 .6mm; color: var(--print-primary); font-size: 8pt; line-height: 1.2; }
  .signatures { position: absolute; left: 3mm; right: 3mm; bottom: 3.5mm; display: flex; justify-content: space-between; gap: 10mm; font-size: 9pt; text-align: center; }
  .signature { width: 29mm; border-top: .3mm solid var(--print-sidebar); padding-top: .6mm; line-height: 1.1; }
  .contact-strip { position: absolute; bottom: 0; left: 0; right: 0; height: 3mm; border-radius: 0 0 2.7mm 2.7mm; background: linear-gradient(90deg, var(--print-primary), var(--print-sidebar)); color: white; display: flex; align-items: center; justify-content: center; font-size: 7pt; direction: ltr; }
  .print-help { padding: 12px; text-align: center; background: var(--print-primary-soft); font-size: 16px; }
  @media print { .print-help { display: none; } body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
`;

export function buildCardFrontHtml(profile, resolveMediaUrl, badgeText = "") {
  const logoUrl = profile?.logo
    ? escapeHtml(resolveMediaUrl(profile.logo))
    : "";
  const logo = logoUrl
    ? `<img class="brand-logo" src="${logoUrl}" alt="مدرسہ لوگو"/>`
    : `<div class="brand-logo brand-placeholder">${escapeHtml((profile?.name || "م").charAt(0))}</div>`;
  return `<article class="id-card front"><span class="corner corner-top"></span><span class="corner corner-bottom"></span>${logo}<h1 class="brand-name">${escapeHtml(profile?.name || "مدرسہ")}</h1>${profile?.name_english ? `<p class="brand-english" dir="ltr">${escapeHtml(profile.name_english)}</p>` : ""}${badgeText ? `<p class="role-badge">${escapeHtml(badgeText)}</p>` : ""}</article>`;
}

export function buildCardFieldHtml(label, value, latin = false, extra = "") {
  return `<div class="field ${extra}"><dt>${label}</dt><dd${latin ? ' class="latin"' : ""}>${escapeHtml(value || "—")}</dd></div>`;
}

export function buildCardDocumentHtml({
  pairs,
  paper = "A4",
  title = "شناختی کارڈ",
  themeCss = "",
  fontDataUrl = "",
}) {
  if (!["A4", "A6"].includes(paper)) throw new Error("Unsupported paper size.");
  const sheets = [];
  const perSheet = paper === "A4" ? 4 : 1;
  for (let index = 0; index < pairs.length; index += perSheet) {
    sheets.push(
      `<section class="sheet">${pairs.slice(index, index + perSheet).join("")}</section>`,
    );
  }
  const layout =
    paper === "A4"
      ? ".sheet{width:210mm;height:297mm;padding:37.5mm 18.4mm;display:flex;flex-direction:column;gap:2mm}.pair{display:flex;gap:2mm;direction:ltr}"
      : ".sheet{width:105mm;height:148mm;padding:18mm 9.7mm}.pair{display:flex;flex-direction:column;gap:2mm}.back{transform:rotate(180deg)}";
  const fontCss = fontDataUrl
    ? `@font-face{font-family:"Alan Sans";src:url("${escapeHtml(fontDataUrl)}") format("truetype");font-weight:400;font-style:normal;font-display:block}`
    : "";
  return `<!doctype html><html lang="ur" dir="rtl"><head><meta charset="utf-8"/><title>${escapeHtml(title)}</title><style>${fontCss}${themeCss}${baseCardCss}@page{size:${paper} portrait;margin:0}${layout}.sheet{break-after:page}.sheet:last-child{break-after:auto}</style></head><body><aside class="print-help">پرنٹ سائز 100% / Actual size منتخب کریں۔ کارڈ: 85.6 × 54 ملی میٹر۔</aside>${sheets.join("")}</body></html>`;
}

export function fitIdCards(printDocument, overflowMessage) {
  for (const card of printDocument.querySelectorAll(".back")) {
    const details = card.querySelector(".additional-info");
    const signatures = card.querySelector(".signatures");
    // A6 rotates the back 180deg. Screen bounding rectangles reverse top/bottom
    // and falsely report a collision. Layout offsets ignore that print rotation.
    const overlaps = () =>
      details.offsetTop + details.offsetHeight > signatures.offsetTop;
    card.classList.remove("compact-spacing");
    if (overlaps()) card.classList.add("compact-spacing");
    if (overlaps()) {
      throw new Error(overflowMessage);
    }
  }
}

export async function waitForCardAssets(printWindow, fitFn) {
  const fonts = await printWindow.document.fonts.load('12pt "Alan Sans"');
  if (!fonts.length)
    throw new Error("Alan Sans فونٹ لوڈ نہیں ہوا۔ کارڈ پرنٹ نہیں کیا گیا۔");
  await printWindow.document.fonts.ready;
  await Promise.all(
    Array.from(printWindow.document.images, (image) => {
      if (image.complete) return Promise.resolve();
      return new Promise((resolve) => {
        image.addEventListener("load", resolve, { once: true });
        image.addEventListener("error", resolve, { once: true });
      });
    }),
  );
  if (
    Array.from(printWindow.document.images).some((image) => !image.naturalWidth)
  ) {
    throw new Error("کارڈ کی تصویر لوڈ نہیں ہو سکی۔ دوبارہ کوشش کریں۔");
  }
  fitFn(printWindow.document);
}
