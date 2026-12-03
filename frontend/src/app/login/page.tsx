import React from "react";
import { redirect } from "next/navigation";
import LoginClient from "@/components/LoginClient";
import { serverFetch } from "@/lib/server-api";
import type { User } from "@/types/portal";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ registered?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [meRes, params] = await Promise.all([
    serverFetch<{ user: User | null }>("/auth/me"),
    searchParams,
  ]);

  const user = meRes.data?.user;
  if (user) {
    if (user.role === "admin") redirect("/admin/dashboard");
    if (user.role === "reporter") redirect("/reporter/dashboard");
    redirect("/");
  }

  return <LoginClient registeredSuccess={params.registered === "1"} />;
}
