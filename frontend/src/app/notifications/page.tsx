import React from "react";
import NotificationsClient from "@/components/NotificationsClient";
import { serverFetch } from "@/lib/server-api";
import type { NotificationRecord, User } from "@/types/portal";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const [meRes, notifRes] = await Promise.all([
    serverFetch<{ user: User | null }>("/auth/me"),
    serverFetch<{ breaking: NotificationRecord[]; personal: NotificationRecord[] }>(
      "/notifications"
    ),
  ]);

  const currentUser = meRes.data?.user ?? null;
  const breaking = notifRes.data?.breaking ?? [];
  const personal = notifRes.data?.personal ?? [];

  return (
    <NotificationsClient
      currentUser={currentUser}
      initialPersonal={personal}
      breaking={breaking}
    />
  );
}
