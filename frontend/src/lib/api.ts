export async function clientFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers as Record<string, string> | undefined),
  };

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export function resolveImageUrl(imagePath?: string | null): string {
  if (!imagePath || !imagePath.trim()) {
    return "/images/samples/default_news.svg";
  }
  const clean = imagePath.trim().replace(/^\/+/, "");
  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return clean;
  }
  if (clean.startsWith("static/")) {
    return `/${clean.slice("static/".length)}`;
  }
  return `/${clean}`;
}

export function formatDate(isoOrStr: string): string {
  if (!isoOrStr) return "";
  const d = new Date(isoOrStr);
  if (Number.isNaN(d.getTime())) {
    return isoOrStr.slice(0, 10);
  }
  return d.toISOString().slice(0, 10);
}

export function formatDateTime(isoOrStr: string): string {
  if (!isoOrStr) return "";
  const d = new Date(isoOrStr);
  if (Number.isNaN(d.getTime())) {
    return isoOrStr.slice(0, 16);
  }
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)}`;
}

export function truncateText(text: string, maxLen: number): string {
  if (!text) return "";
  const singleLine = text.replace(/\s+/g, " ").trim();
  if (singleLine.length <= maxLen) return singleLine;
  return `${singleLine.slice(0, maxLen)}...`;
}
