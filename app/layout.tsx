import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ToastProvider } from "@/components/toast";
import { BASE_URL } from "@/lib/api";

export const metadata: Metadata = {
  title: "Uniora — Discover Events",
  description: "Uniora Event Orchestration – discover, organize, and manage events",
};

const AUTH_IMAGES = [
  "/Business_Travel_Trends_Bleisure_Event-Cvent_CONNECT_2023.jpg",
  "/DSC0210.jpg",
  "/event-marketing-goals-scaled.jpg",
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head suppressHydrationWarning>
        {/* Every event/document image goes through a fetch() to the backend (see
            components/remote-image.tsx) - warming up the connection here means the first image
            request on a page doesn't also pay for DNS + TLS handshake to the backend/ngrok host. */}
        <link rel="preconnect" href={BASE_URL} crossOrigin="anonymous" />
        <link rel="dns-prefetch" href={BASE_URL} />
        {AUTH_IMAGES.map((src, i) => (
          <link
            key={src}
            rel="preload"
            as="image"
            href={src}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            {...(i === 0 ? { fetchPriority: "high" } as any : {})}
          />
        ))}
      </head>
      <body>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
