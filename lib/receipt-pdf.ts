import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import type { ReceiptRes } from "./types";

// Renders a ReceiptRes (data fetched from the backend) into a downloadable PDF entirely
// client-side, per spec - the backend only ever returns structured data, never a PDF.
export async function downloadReceiptPdf(receipt: ReceiptRes) {
  const qrDataUrl = await QRCode.toDataURL(receipt.bookingNumber, { width: 120, margin: 1 });

  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(18);
  doc.text("Uniora", 14, y);
  doc.setFontSize(11);
  doc.text("Booking Receipt", 196, y, { align: "right" });
  y += 12;

  doc.setDrawColor(220);
  doc.line(14, y, 196, y);
  y += 10;

  // QR code top-right
  doc.addImage(qrDataUrl, "PNG", 160, y - 4, 32, 32);

  doc.setFontSize(10);
  const row = (label: string, value: string) => {
    doc.setTextColor(120);
    doc.text(label, 14, y);
    doc.setTextColor(20);
    doc.text(value || "-", 70, y);
    y += 7;
  };

  row("Booking Number", receipt.bookingNumber);
  row("Event", receipt.eventTitle);
  row("Date", `${receipt.eventStartDate} ${receipt.eventStartTime}`);
  if (receipt.venueName) row("Venue", `${receipt.venueName}${receipt.venueCity ? ", " + receipt.venueCity : ""}`);
  row("Booked By", `${receipt.contactName} (${receipt.contactEmail})`);
  row("Payment Method", receipt.paymentGateway);
  if (receipt.paymentRef) row("Payment Reference", receipt.paymentRef);
  if (receipt.paidAt) row("Paid At", new Date(receipt.paidAt).toLocaleString());

  // ensure we're below the QR image
  if (y < 56) y = 56;

  y += 6;
  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text("Scan QR to verify booking", 161, y);
  y += 8;

  doc.setFontSize(11);
  doc.setTextColor(20);
  doc.text("Tickets", 14, y);
  y += 8;

  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text("Ticket", 14, y);
  doc.text("Qty", 130, y);
  doc.text("Unit Price", 150, y);
  doc.text("Subtotal", 180, y, { align: "right" });
  y += 6;
  doc.setDrawColor(230);
  doc.line(14, y, 196, y);
  y += 6;

  doc.setTextColor(20);
  receipt.items.forEach((item) => {
    doc.text(item.ticketTypeNameSnapshot, 14, y);
    doc.text(String(item.quantity), 130, y);
    doc.text(item.unitPrice.toFixed(2), 150, y);
    doc.text(item.subtotal.toFixed(2), 196, y, { align: "right" });
    y += 7;
  });

  y += 4;
  doc.line(14, y, 196, y);
  y += 10;
  doc.setFontSize(12);
  doc.text("Total Paid", 14, y);
  doc.text(`${receipt.currencyCode || ""} ${receipt.totalAmount.toFixed(2)}`, 196, y, { align: "right" });

  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text("This is a system-generated receipt from Uniora.", 14, 285);

  doc.save(`${receipt.bookingNumber}-receipt.pdf`);
}
