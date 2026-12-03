import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Calendar,
  Eye,
  FolderOpen,
  MessageCircle,
  UserCircle2,
} from "lucide-react";
import CommentSection from "@/components/CommentSection";
import { formatDate, formatDateTime, resolveImageUrl } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import type { CommentRecord, NewsArticle, User } from "@/types/portal";

export const dynamic = "force-dynamic";

interface NewsDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function NewsDetailPage({ params }: NewsDetailPageProps) {
  const { id } = await params;
  const newsId = Number.parseInt(id, 10);
  if (!Number.isInteger(newsId) || newsId <= 0) {
    notFound();
  }

  const [detailRes, meRes] = await Promise.all([
    serverFetch<{ article: NewsArticle; comments: CommentRecord[]; related: NewsArticle[] }>(
      `/news/${newsId}`
    ),
    serverFetch<{ user: User | null }>("/auth/me"),
  ]);

  if (detailRes.status === 403) {
    redirect("/");
  }
  if (!detailRes.ok || !detailRes.data) {
    notFound();
  }

  const { article, comments, related } = detailRes.data;
  const currentUser = meRes.data?.user ?? null;

  const paragraphs = article.content
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div>
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb">
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>/</li>
          <li>
            <Link href={`/search?category=${article.categoryId}`}>{article.categoryName}</Link>
          </li>
          <li>/</li>
          <li>Article</li>
        </ol>
      </nav>

      {/* Preview Mode Banner for Unpublished Articles */}
      {article.status !== "Published" && (
        <div className="alert alert-warning" style={{ justifyContent: "flex-start" }}>
          <Eye size={17} />
          <div>
            <strong>Preview Mode:</strong> This article currently has status{" "}
            <strong>{article.status}</strong> and is not visible on the public portal.
          </div>
        </div>
      )}

      <div className="detail-layout">
        <div>
          <article className="article-panel">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "0.6rem",
                marginBottom: "0.6rem",
              }}
            >
              <span className="badge badge-category">{article.categoryName}</span>
              <span className="news-meta">
                <Calendar size={13} /> {formatDateTime(article.date)}
              </span>
            </div>

            <h1
              className="headline-serif"
              style={{ color: "var(--brand-navy)", margin: "0 0 0.9rem", fontSize: "1.9rem", lineHeight: 1.25 }}
            >
              {article.title}
            </h1>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "1.2rem",
                paddingBottom: "0.85rem",
                marginBottom: "1.25rem",
                borderBottom: "1px solid var(--border-subtle)",
              }}
              className="news-meta"
            >
              <span>
                <UserCircle2 size={14} /> Reported by <strong>{article.authorName}</strong>
              </span>
              <span>
                <MessageCircle size={14} /> {comments.length} Comment(s)
              </span>
            </div>

            <img
              src={resolveImageUrl(article.image)}
              alt={article.title}
              className="article-hero-img"
            />

            <div className="article-body">
              {paragraphs.map((block, idx) => (
                <p key={idx}>
                  {block.split("\n").map((line, lIdx, arr) => (
                    <React.Fragment key={lIdx}>
                      {line}
                      {lIdx < arr.length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </p>
              ))}
            </div>
          </article>

          <CommentSection
            newsId={article.newsId}
            articleStatus={article.status}
            currentUser={currentUser}
            initialComments={comments}
          />
        </div>

        {/* Sidebar */}
        <aside style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <div className="card">
            <div className="card-header card-header-navy">
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <FolderOpen size={15} /> Related in {article.categoryName}
              </span>
            </div>
            <div className="card-body" style={{ padding: related.length === 0 ? "1rem" : "0.25rem 1rem" }}>
              {related.length === 0 ? (
                <p style={{ color: "var(--text-muted)", fontSize: "0.86rem", margin: 0 }}>
                  No other published stories in this category yet.
                </p>
              ) : (
                <div className="list-group">
                  {related.map((rel) => (
                    <Link
                      key={rel.newsId}
                      href={`/news/${rel.newsId}`}
                      className="list-item"
                      style={{ paddingLeft: 0, paddingRight: 0, textDecoration: "none" }}
                    >
                      <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--brand-navy)" }}>
                        {rel.title}
                      </div>
                      <div className="news-meta" style={{ marginTop: "0.25rem" }}>
                        {formatDate(rel.date)}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <h6 style={{ margin: "0 0 0.6rem", color: "var(--brand-navy)", fontSize: "0.95rem" }}>
                Search More Stories
              </h6>
              <form action="/search" method="get" style={{ display: "grid", gap: "0.55rem" }}>
                <input
                  type="search"
                  name="q"
                  className="form-control form-control-sm"
                  placeholder="Keyword..."
                />
                <button type="submit" className="btn btn-sm btn-red">
                  Search Archive
                </button>
              </form>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
