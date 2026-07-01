import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ToastProvider } from "@/components/toast";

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
