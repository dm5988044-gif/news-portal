import React from "react";
import { redirect } from "next/navigation";
import ReporterDashboardClient from "@/components/ReporterDashboardClient";
import { serverFetch } from "@/lib/server-api";
import type { ReporterDashboardData, User } from "@/types/portal";

export const dynamic = "force-dynamic";

export default async function ReporterDashboardPage() {
  const meRes = await serverFetch<{ user: User | null }>("/auth/me");
  const user = meRes.data?.user;

  if (!user) {
    redirect("/login");
  }
  if (user.role !== "reporter") {
    redirect("/");
  }

  const dashRes = await serverFetch<ReporterDashboardData>("/reporter/dashboard");
  if (!dashRes.ok || !dashRes.data) {
    return (
      <div className="alert alert-danger">
        Unable to load Reporter Dashboard. Ensure the Node.js backend is running.
      </div>
    );
  }

  return <ReporterDashboardClient initialData={dashRes.data} />;
}
