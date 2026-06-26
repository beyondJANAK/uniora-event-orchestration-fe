"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function EventsRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const search = searchParams.get("search");
    router.replace(search ? `/?search=${encodeURIComponent(search)}` : "/");
  }, [router, searchParams]);

  return null;
}

export default function EventsPage() {
  return (
    <Suspense fallback={null}>
      <EventsRedirect />
    </Suspense>
  );
}
