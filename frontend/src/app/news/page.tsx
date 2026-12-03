import { redirect } from "next/navigation";

interface LegacyNewsQueryProps {
  searchParams: Promise<{ id?: string }>;
}

export default async function LegacyNewsRedirectPage({ searchParams }: LegacyNewsQueryProps) {
  const { id } = await searchParams;
  const parsed = Number.parseInt(id || "", 10);
  if (Number.isInteger(parsed) && parsed > 0) {
    redirect(`/news/${parsed}`);
  }
  redirect("/");
}
