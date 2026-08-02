"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Icon from "@/components/icon";

export default function BookingResultErrorPage() {
  return (
    <Suspense fallback={null}>
      <BookingResultErrorContent />
    </Suspense>
  );
}

function BookingResultErrorContent() {
  const searchParams = useSearchParams();
  const status = searchParams.get("status");

  return (
    <div className="section" style={{ maxWidth: 560, margin: "0 auto", textAlign: "center" }}>
      <Icon name="alert-circle" size={48} />
      <h1 style={{ fontSize: 22, fontWeight: 700, margin: "16px 0 8px" }}>
        {status === "error" ? "Something Went Wrong" : "Payment Result Unavailable"}
      </h1>
      <p style={{ color: "var(--text-secondary)", marginBottom: 24 }}>
        We couldn&apos;t confirm the outcome of your payment. If money was deducted, your booking
        will still be updated shortly - check My Bookings, or contact support with your payment
        reference if it doesn&apos;t appear there.
      </p>

      <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
        <Link href="/account/bookings" className="btn btn--primary">View My Bookings</Link>
        <Link href="/" className="btn btn--outline">Back to Home</Link>
      </div>
    </div>
  );
}
