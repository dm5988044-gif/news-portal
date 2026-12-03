import React from "react";
import Link from "next/link";
import { ChevronRight, User as UserIcon } from "lucide-react";
import { formatDate, resolveImageUrl, truncateText } from "@/lib/api";
import type { NewsArticle } from "@/types/portal";

interface NewsCardProps {
  article: NewsArticle;
}

export default function NewsCard({ article }: NewsCardProps) {
  return (
    <article className="news-card">
      <Link href={`/news/${article.newsId}`}>
        <img
          src={resolveImageUrl(article.image)}
          alt={article.title}
          className="news-card-img"
        />
      </Link>
      <div className="news-card-body">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
          <span className="badge badge-category">{article.categoryName}</span>
          <span className="news-meta">{formatDate(article.date)}</span>
        </div>

        <h4 className="news-card-title">
          <Link href={`/news/${article.newsId}`}>{article.title}</Link>
        </h4>

        <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", flex: 1, margin: "0 0 0.85rem" }}>
          {truncateText(article.content, 135)}
        </p>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid var(--border-subtle)",
            paddingTop: "0.6rem",
            marginTop: "auto",
          }}
        >
          <span className="news-meta">
            <UserIcon size={12} /> {article.authorName}
          </span>
          <Link
            href={`/news/${article.newsId}`}
            style={{
              fontSize: "0.84rem",
              fontWeight: 600,
              color: "var(--brand-red)",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.15rem",
            }}
          >
            Read More <ChevronRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
