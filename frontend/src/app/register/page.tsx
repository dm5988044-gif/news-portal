import React from "react";
import { redirect } from "next/navigation";
import RegisterClient from "@/components/RegisterClient";
import { serverFetch } from "@/lib/server-api";
import type { User } from "@/types/portal";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const meRes = await serverFetch<{ user: User | null }>("/auth/me");
  if (meRes.data?.user) {
    redirect("/");
  }

  return <RegisterClient />;
}
