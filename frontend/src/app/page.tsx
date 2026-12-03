import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  MessageSquareText,
  Newspaper,
  SlidersHorizontal,
  Star,
  User as UserIcon,
} from "lucide-react";
import NewsCard from "@/components/NewsCard";
import { formatDateTime, resolveImageUrl, truncateText } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import type { Category, NewsArticle } from "@/types/portal";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const selectedCategory = Number.parseInt(params.category || "", 10);
  const catFilter = Number.isInteger(selectedCategory) && selectedCategory > 0 ? selectedCategory : null;

  const [newsRes, catRes] = await Promise.all([
    serverFetch<{ articles: NewsArticle[] }>(catFilter ? `/news?category=${catFilter}` : "/news"),
    serverFetch<{ categories: Category[] }>("/categories?scope=published"),
  ]);

  const backendUnavailable = !newsRes.ok;
  const articles = newsRes.data?.articles ?? [];
  const categories = catRes.data?.categories ?? [];
  const lead = articles[0] ?? null;
  const remaining = articles.slice(1);

  return (
    <div>
      {backendUnavailable && (
        <div className="alert alert-warning">
          <span>
            {newsRes.error ||
              "Unable to reach the Node.js backend API. Ensure the backend server is running and connected to Neon PostgreSQL."}
          </span>
        </div>
      )}

      {/* Category Pills */}
      <section className="category-bar">
        <span className="category-bar-label">Browse Sections:</span>
        <Link href="/" className={`category-pill ${catFilter === null ? "active" : ""}`}>
          All News
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.categoryId}
            href={`/?category=${cat.categoryId}`}
            className={`category-pill ${catFilter === cat.categoryId ? "active" : ""}`}
          >
            {cat.categoryName}
            <span className="badge badge-pill badge-muted">{cat.articleCount}</span>
          </Link>
        ))}
      </section>

      {articles.length === 0 ? (
        <div className="alert alert-light" style={{ display: "block", textAlign: "center", padding: "3rem 1.5rem" }}>
          <Newspaper size={38} color="#64748b" style={{ marginBottom: "0.5rem" }} />
          <h4 className="headline-serif" style={{ color: "var(--brand-navy)", margin: "0.4rem 0" }}>
            No Published News Found
          </h4>
          <p style={{ color: "var(--text-muted)", margin: "0 0 1rem" }}>
            There are currently no published articles matching the selected category.
          </p>
          <Link href="/" className="btn btn-navy btn-sm">
            View All Sections
          </Link>
        </div>
      ) : (
        <>
          {/* Featured Top Story */}
          {lead && (
            <section style={{ marginBottom: "2.5rem" }}>
              <div className="section-heading">
                <h2>
                  <Star size={19} color="#C8102E" fill="#C8102E" /> Top Story
                </h2>
                <span style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                  {articles.length} published article(s)
                </span>
              </div>

              <div className="featured-card">
                <div>
                  <img
                    src={resolveImageUrl(lead.image)}
                    alt={lead.title}
                    className="featured-image"
                  />
                </div>
                <div className="featured-body">
                  <div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: "0.65rem",
                        marginBottom: "0.6rem",
                      }}
                    >
                      <span className="badge badge-category">{lead.categoryName}</span>
                      <span className="news-meta">
                        <Clock size={12} /> {formatDateTime(lead.date)}
                      </span>
                      <span className="news-meta">
                        <UserIcon size={12} /> By {lead.authorName}
                      </span>
                    </div>

                    <h3
                      className="headline-serif"
                      style={{
                        color: "var(--brand-navy)",
                        fontSize: "1.45rem",
                        lineHeight: 1.3,
                        margin: "0 0 0.85rem",
                      }}
                    >
                      <Link href={`/news/${lead.newsId}`} style={{ textDecoration: "none" }}>
                        {lead.title}
                      </Link>
                    </h3>

                    <p style={{ color: "#475569", margin: "0 0 1.25rem" }}>
                      {truncateText(lead.content, 260)}
                    </p>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      borderTop: "1px solid var(--border-subtle)",
                      paddingTop: "0.85rem",
                    }}
                  >
                    <span className="news-meta">
                      <MessageSquareText size={13} /> {lead.commentCount} comment(s)
                    </span>
                    <Link href={`/news/${lead.newsId}`} className="btn btn-navy btn-sm">
                      Read Full Article <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Latest Published News Grid */}
          <section id="latest-news">
            <div className="section-heading">
              <h3>
                <Newspaper size={20} /> Latest Published News
              </h3>
              <Link href="/search" className="btn btn-sm btn-outline-navy">
                Advanced Search <SlidersHorizontal size={13} />
              </Link>
            </div>

            {remaining.length > 0 ? (
              <div className="news-grid">
                {remaining.map((art) => (
                  <NewsCard key={art.newsId} article={art} />
                ))}
              </div>
            ) : (
              <div className="alert alert-light" style={{ display: "block", textAlign: "center", padding: "1.5rem" }}>
                <p style={{ margin: 0, color: "var(--text-muted)" }}>
                  No additional published stories in this section right now.
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
