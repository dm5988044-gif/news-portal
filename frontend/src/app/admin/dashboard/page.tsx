import React from "react";
import { redirect } from "next/navigation";
import AdminDashboardClient from "@/components/AdminDashboardClient";
import { serverFetch } from "@/lib/server-api";
import type { AdminDashboardData, NewsStatus, User } from "@/types/portal";

export const dynamic = "force-dynamic";

type AdminTab = "news" | "users" | "categories" | "comments" | "notifications";
type StatusFilter = "All" | NewsStatus;

const VALID_TABS = new Set<AdminTab>(["news", "users", "categories", "comments", "notifications"]);
const VALID_STATUSES = new Set<StatusFilter>(["All", "Pending", "Approved", "Published", "Rejected"]);

interface AdminDashboardPageProps {
  searchParams: Promise<{ tab?: string; status?: string }>;
}

export default async function AdminDashboardPage({ searchParams }: AdminDashboardPageProps) {
  const [meRes, params] = await Promise.all([
    serverFetch<{ user: User | null }>("/auth/me"),
    searchParams,
  ]);

  const user = meRes.data?.user;
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "admin") {
    redirect("/");
  }

  const tab: AdminTab = VALID_TABS.has(params.tab as AdminTab)
    ? (params.tab as AdminTab)
    : "news";
  const status: StatusFilter = VALID_STATUSES.has(params.status as StatusFilter)
    ? (params.status as StatusFilter)
    : "All";

  const query = status !== "All" ? `?status=${encodeURIComponent(status)}` : "";
  const dashRes = await serverFetch<AdminDashboardData>(`/admin/dashboard${query}`);

  if (!dashRes.ok || !dashRes.data) {
    return (
      <div className="alert alert-danger">
        Unable to load Admin Dashboard. Ensure the Node.js backend is running.
      </div>
    );
  }

  return (
    <AdminDashboardClient
      initialData={dashRes.data}
      currentAdminId={user.userId}
      initialTab={tab}
      initialStatus={status}
    />
  );
}
