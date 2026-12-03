import React from "react";
import Link from "next/link";
import { Filter, Search, X } from "lucide-react";
import NewsCard from "@/components/NewsCard";
import { serverFetch } from "@/lib/server-api";
import type { Category, NewsArticle } from "@/types/portal";

export const dynamic = "force-dynamic";

interface SearchPageProps {
  searchParams: Promise<{ q?: string; category?: string; date?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const keyword = (params.q || "").trim();
  const category = (params.category || "").trim();
  const dateFilter = (params.date || "").trim();

  const qs = new URLSearchParams();
  if (keyword) qs.set("q", keyword);
  if (category) qs.set("category", category);
  if (dateFilter) qs.set("date", dateFilter);

  const [newsRes, catRes] = await Promise.all([
    serverFetch<{ articles: NewsArticle[] }>(`/news${qs.toString() ? `?${qs.toString()}` : ""}`),
    serverFetch<{ categories: Category[] }>("/categories"),
  ]);

  const results = newsRes.data?.articles ?? [];
  const categories = catRes.data?.categories ?? [];

  return (
    <div>
      <div className="section-heading">
        <h2>
          <Search size={21} /> Search &amp; Filter News Archive
        </h2>
      </div>

      <div className="card" style={{ marginBottom: "1.4rem" }}>
        <div className="card-body">
          <form method="get" action="/search" className="search-filter-grid">
            <div>
              <label htmlFor="searchKeyword" className="form-label">
                Keyword
              </label>
              <input
                type="search"
                id="searchKeyword"
                name="q"
                defaultValue={keyword}
                className="form-control"
                placeholder="Search headline, content, or author..."
              />
            </div>

            <div>
              <label htmlFor="searchCategory" className="form-label">
                Category
              </label>
              <select
                id="searchCategory"
                name="category"
                defaultValue={category}
                className="form-select"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.categoryId} value={String(cat.categoryId)}>
                    {cat.categoryName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="searchDate" className="form-label">
                Publish Date
              </label>
              <input
                type="date"
                id="searchDate"
                name="date"
                defaultValue={dateFilter}
                className="form-control"
              />
            </div>

            <div style={{ display: "flex", gap: "0.45rem" }}>
              <button type="submit" className="btn btn-navy">
                <Filter size={14} /> Filter
              </button>
              <Link href="/search" className="btn btn-outline-secondary" title="Clear Filters">
                <X size={15} />
              </Link>
            </div>
          </form>
        </div>
      </div>

      <div style={{ marginBottom: "1rem", fontSize: "0.88rem", color: "var(--text-muted)" }}>
        Showing <strong>{results.length}</strong> published article(s)
      </div>

      {results.length === 0 ? (
        <div className="alert alert-light" style={{ display: "block", textAlign: "center", padding: "3rem 1.5rem" }}>
          <Search size={36} color="#64748b" style={{ marginBottom: "0.5rem" }} />
          <h4 className="headline-serif" style={{ color: "var(--brand-navy)", margin: "0.4rem 0" }}>
            No Matching News Articles Found
          </h4>
          <p style={{ color: "var(--text-muted)", margin: "0 0 1rem" }}>
            Try adjusting your search keywords, selecting a different category, or clearing the date filter.
          </p>
          <Link href="/search" className="btn btn-navy btn-sm">
            Show All Published Articles
          </Link>
        </div>
      ) : (
        <div className="news-grid">
          {results.map((art) => (
            <NewsCard key={art.newsId} article={art} />
          ))}
        </div>
      )}
    </div>
  );
}
