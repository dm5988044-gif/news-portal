"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, MessageSquareQuote, Send } from "lucide-react";
import { clientFetch, formatDateTime } from "@/lib/api";
import type { CommentRecord, NewsStatus, User } from "@/types/portal";

interface CommentSectionProps {
  newsId: number;
  articleStatus: NewsStatus;
  currentUser: User | null;
  initialComments: CommentRecord[];
}

export default function CommentSection({
  newsId,
  articleStatus,
  currentUser,
  initialComments,
}: CommentSectionProps) {
  const router = useRouter();
  const [comments, setComments] = useState<CommentRecord[]>(initialComments);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmed = commentText.trim();
    if (!trimmed) {
      setError("Please enter a comment before submitting.");
      return;
    }
    if (trimmed.length > 1000) {
      setError("Comment is too long (maximum 1000 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await clientFetch<{ message: string; comment: CommentRecord }>(
        `/news/${newsId}/comments`,
        {
          method: "POST",
          body: JSON.stringify({ comment: trimmed }),
        }
      );
      setComments((prev) => [res.comment, ...prev]);
      setCommentText("");
      setSuccess(res.message);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post comment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="comments-section" className="article-panel" style={{ marginTop: "1.5rem" }}>
      <div className="section-heading">
        <h3>
          <MessageSquareQuote size={20} /> Reader Comments ({comments.length})
        </h3>
      </div>

      {success && (
        <div className="alert alert-success" role="alert">
          <span>{success}</span>
        </div>
      )}

      {articleStatus === "Published" && currentUser && (
        <div className="card" style={{ marginBottom: "1.25rem" }}>
          <div className="card-body">
            <h5 style={{ margin: "0 0 0.6rem", color: "var(--brand-navy)", fontSize: "1rem" }}>
              Add a Comment
            </h5>
            {error && (
              <div className="alert alert-danger" style={{ padding: "0.5rem 0.75rem", fontSize: "0.86rem" }}>
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <textarea
                  className="form-control"
                  rows={3}
                  maxLength={1000}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={`Share your thoughts as ${currentUser.name}...`}
                />
              </div>
              <button type="submit" disabled={submitting} className="btn btn-navy btn-sm">
                <Send size={13} /> {submitting ? "Posting..." : "Post Comment"}
              </button>
            </form>
          </div>
        </div>
      )}

      {articleStatus === "Published" && !currentUser && (
        <div className="alert alert-light" style={{ marginBottom: "1.25rem" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
            <Lock size={15} /> Please log in to post a comment on this article.
          </span>
          <Link href="/login" className="btn btn-sm btn-navy">
            Login to Comment
          </Link>
        </div>
      )}

      {comments.length === 0 ? (
        <p style={{ color: "var(--text-muted)", fontStyle: "italic", margin: 0 }}>
          No comments yet. Be the first reader to share your perspective.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {comments.map((cm) => (
            <div key={cm.commentId} className="comment-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "0.3rem",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <strong style={{ color: "var(--brand-navy)" }}>{cm.commenterName}</strong>{" "}
                  <span
                    className="badge badge-muted"
                    style={{ textTransform: "uppercase", fontSize: "0.68rem", marginLeft: "0.3rem" }}
                  >
                    {cm.commenterRole}
                  </span>
                </div>
                <span className="news-meta">{formatDateTime(cm.date)}</span>
              </div>
              <p style={{ margin: 0, color: "var(--text-primary)" }}>{cm.comment}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
