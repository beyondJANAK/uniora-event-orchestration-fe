import { jsPDF } from "jspdf";
import type { BookingRes, ReceiptRes } from "./types";

export function buildQrPayload(booking: BookingRes): string {
  return JSON.stringify({
    bookingNumber: booking.bookingNumber,
    event: booking.eventTitle,
    status: booking.status,
    contactName: booking.contactName,
    contactEmail: booking.contactEmail,
    contactPhone: booking.contactPhone ?? undefined,
    totalAmount: booking.totalAmount,
    currency: booking.currencyCode ?? "NPR",
    bookedOn: booking.createdDate,
    tickets: booking.items.map((item) => ({
      type: item.ticketTypeNameSnapshot,
      qty: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal,
    })),
    paymentRef: booking.latestPayment?.gatewayRef ?? undefined,
    paymentGateway: booking.latestPayment?.gateway ?? undefined,
  });
}

// ── Colors from globals.css ───────────────────────────────────────────────────
const NAVY: [number, number, number]    = [11, 25, 41];     // --sidebar-bg  #0b1929
const NAVY2: [number, number, number]   = [22, 52, 85];     // --sidebar-active #163455
const BG: [number, number, number]      = [240, 244, 248];  // --bg          #f0f4f8
const BG_SUB: [number, number, number]  = [232, 237, 242];  // --bg-subtle   #e8edf2
const BORDER: [number, number, number]  = [221, 227, 234];  // --border      #dde3ea
const TEXT: [number, number, number]    = [13, 27, 38];     // --text        #0d1b26
const TEXT_S: [number, number, number]  = [74, 96, 112];    // --text-secondary #4a6070
const TEXT_T: [number, number, number]  = [128, 153, 170];  // --text-tertiary #8099aa
const WHITE: [number, number, number]   = [255, 255, 255];
const WARN: [number, number, number]    = [217, 119, 6];    // --warning     #d97706
const WARN_L: [number, number, number]  = [254, 243, 199];  // --warning-light
const WARN_T: [number, number, number]  = [120, 53, 15];    // amber-900

async function fetchImg(src: string): Promise<string | null> {
  try {
    const blob = await fetch(src).then((r) => r.blob());
    return new Promise((resolve) => {
      const r = new FileReader();
      r.onloadend = () => resolve(r.result as string);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadReceiptPdf(receipt: ReceiptRes, qrDataUrl: string) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const PW = 210;
  const ML = 16;
  const MR = 194;
  const CW = MR - ML;

  const logo = await fetchImg("/logo-mark-white.png");

  // ── Header ────────────────────────────────────────────────────────────────
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, PW, 38, "F");

  if (logo) doc.addImage(logo, "PNG", ML, 9, 20, 20);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...WHITE);
  doc.text("UNIORA", ML + 24, 22);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(90, 146, 184); // --sidebar-text #5a92b8
  doc.text("Discover. Connect. Experience.", ML + 24, 28.5);

  // "Booking Receipt" badge — navy-2 fill (same dark family, not cyan)
  doc.setFillColor(...NAVY2);
  doc.roundedRect(MR - 44, 12, 46, 14, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...WHITE);
  doc.text("BOOKING RECEIPT", MR - 21, 20.5, { align: "center" });

  let y = 48;

  // ── Reference row ─────────────────────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...TEXT);
  doc.text(receipt.bookingNumber, ML, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...TEXT_T);
  doc.text(`Issued: ${new Date().toLocaleString()}`, MR, y, { align: "right" });

  y += 5;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.line(ML, y, MR, y);
  y += 9;

  // ── Two-column: details left, QR right ───────────────────────────────────
  const QR = 40;
  const QRX = MR - QR;
  const DET_MAX = QRX - 10;

  // QR card
  doc.setFillColor(...WHITE);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.roundedRect(QRX - 2, y - 2, QR + 4, QR + 10, 2, 2, "FD");
  doc.addImage(qrDataUrl, "PNG", QRX, y, QR, QR);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(...TEXT_T);
  doc.text("Scan at entry", QRX + QR / 2, y + QR + 5.5, { align: "center" });

  const detRow = (label: string, value: string | null | undefined): void => {
    if (!value) return;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_S);
    doc.text(label, ML, y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...TEXT);
    const lines = doc.splitTextToSize(value, DET_MAX - ML) as string[];
    doc.text(lines, ML, y + 5);
    y += 5 + lines.length * 5.2 + 4;
  };

  detRow("EVENT", receipt.eventTitle);
  detRow("DATE & TIME", `${receipt.eventStartDate}  ·  ${receipt.eventStartTime}`);
  if (receipt.venueName)
    detRow("VENUE", `${receipt.venueName}${receipt.venueCity ? ", " + receipt.venueCity : ""}`);
  detRow("ATTENDEE", receipt.contactName);
  detRow("CONTACT", receipt.contactEmail);
  detRow("PAYMENT", receipt.paymentGateway);
  if (receipt.paymentRef) detRow("REFERENCE", receipt.paymentRef);
  if (receipt.paidAt) detRow("PAID AT", new Date(receipt.paidAt).toLocaleString());

  if (y < 57 + QR + 12) y = 57 + QR + 12;

  y += 4;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.line(ML, y, MR, y);
  y += 9;

  // ── Ticket table ──────────────────────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...TEXT);
  doc.text("Ticket Summary", ML, y);
  y += 6;

  // Header row — sidebar navy, white text
  doc.setFillColor(...NAVY);
  doc.rect(ML, y, CW, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...WHITE);
  doc.text("TICKET TYPE", ML + 3, y + 5.2);
  doc.text("QTY", 128, y + 5.2, { align: "right" });
  doc.text("UNIT PRICE", 158, y + 5.2, { align: "right" });
  doc.text("SUBTOTAL", MR - 1, y + 5.2, { align: "right" });
  y += 8;

  receipt.items.forEach((item, i) => {
    doc.setFillColor(...(i % 2 === 0 ? WHITE : BG_SUB));
    doc.rect(ML, y, CW, 8, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...TEXT);
    doc.text(item.ticketTypeNameSnapshot, ML + 3, y + 5.3);
    doc.setTextColor(...TEXT_S);
    doc.text(String(item.quantity), 128, y + 5.3, { align: "right" });
    doc.text(item.unitPrice.toFixed(2), 158, y + 5.3, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...TEXT);
    doc.text(item.subtotal.toFixed(2), MR - 1, y + 5.3, { align: "right" });
    y += 8;
  });

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.line(ML, y, MR, y);
  y += 1;

  // Total row — sidebar-active (darker navy), not cyan
  doc.setFillColor(...NAVY2);
  doc.rect(ML, y, CW, 11, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...WHITE);
  doc.text("TOTAL PAID", ML + 3, y + 7.2);
  doc.text(`${receipt.currencyCode || "NPR"}  ${receipt.totalAmount.toFixed(2)}`, MR - 2, y + 7.2, { align: "right" });
  y += 19;

  // ── Thank-you block ───────────────────────────────────────────────────────
  doc.setFillColor(...BG);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.roundedRect(ML, y, CW, 22, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...TEXT);
  doc.text("Thank you for choosing Uniora!", PW / 2, y + 9, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...TEXT_S);
  doc.text("We're excited to be part of your experience. Show this receipt or QR code at the event entrance.", PW / 2, y + 15.5, { align: "center" });
  doc.text("For assistance, reach out at support@uniora.com or visit uniora.com.", PW / 2, y + 20.5, { align: "center" });
  y += 29;

  // ── Do not share warning ──────────────────────────────────────────────────
  const warnH = 18;
  doc.setFillColor(...WARN_L);
  doc.setDrawColor(...WARN);
  doc.setLineWidth(0.4);
  doc.roundedRect(ML, y, CW, warnH, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...WARN_T);
  doc.text("Do not share this receipt with others.", ML + 5, y + 6.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...WARN_T);
  const warnBody = doc.splitTextToSize(
    "This document contains your personal details and a unique QR code. Sharing it may allow unauthorised entry to the event.",
    CW - 10
  ) as string[];
  doc.text(warnBody, ML + 5, y + 12.5);
  y += warnH + 4;

  // ── Footer ────────────────────────────────────────────────────────────────
  doc.setFillColor(...NAVY);
  doc.rect(0, 282, PW, 15, "F");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(90, 146, 184);
  doc.text(
    "System-generated receipt  ·  Uniora Event Orchestration Platform  ·  No signature required",
    PW / 2, 291, { align: "center" }
  );

  doc.save(`${receipt.bookingNumber}-uniora-receipt.pdf`);
}
