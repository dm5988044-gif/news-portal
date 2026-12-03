import React from "react";
import type { Metadata } from "next";
import "./globals.css";
import PortalShell from "@/components/PortalShell";
import { serverFetch } from "@/lib/server-api";
import type { Category, NotificationRecord, User } from "@/types/portal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Daily Chronicle — Online News Portal",
  description:
    "Online News Portal built with Next.js, Node.js, and Prisma PostgreSQL for Neon.",
};

function formatEditionDate(): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "2-digit",
    year: "numeric",
  }).format(new Date());
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [meRes, catRes, notifRes] = await Promise.all([
    serverFetch<{ user: User | null; unreadCount: number }>("/auth/me"),
    serverFetch<{ categories: Category[] }>("/categories"),
    serverFetch<{ breaking: NotificationRecord[] }>("/notifications?limit=1"),
  ]);

  const user = meRes.data?.user ?? null;
  const unreadCount = meRes.data?.unreadCount ?? 0;
  const categories = catRes.data?.categories ?? [];
  const latestBreaking = notifRes.data?.breaking?.[0] ?? null;

  return (
    <html lang="en">
      <body>
        <PortalShell
          user={user}
          unreadCount={unreadCount}
          categories={categories}
          latestBreaking={latestBreaking}
          editionDate={formatEditionDate()}
        >
          {children}
        </PortalShell>
      </body>
    </html>
  );
}
