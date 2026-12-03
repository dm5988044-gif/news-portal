"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Eye,
  FilePlus2,
  Info,
  ListChecks,
  Pencil,
  PenSquare,
  Send,
  Trash2,
} from "lucide-react";
import { clientFetch, formatDate, formatDateTime, resolveImageUrl } from "@/lib/api";
import type { NewsArticle, NewsStatus, ReporterDashboardData } from "@/types/portal";

interface ReporterDashboardClientProps {
  initialData: ReporterDashboardData;
}

function renderStatusBadge(status: NewsStatus) {
  if (status === "Published") return <span className="badge badge-success">Published</span>;
  if (status === "Approved") return <span className="badge badge-primary">Approved</span>;
  if (status === "Rejected") return <span className="badge badge-red">Rejected</span>;
  return <span className="badge badge-warning">Pending</span>;
}

export default function ReporterDashboardClient({ initialData }: ReporterDashboardClientProps) {
  const [data, setData] = useState<ReporterDashboardData>(initialData);
  const [editingArticle, setEditingArticle] = useState<NewsArticle | null>(null);

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [errors, setErrors] = useState<string[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<NewsArticle | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function refreshDashboard() {
    const fresh = await clientFetch<ReporterDashboardData>("/reporter/dashboard");
    setData(fresh);
  }

  function startEdit(article: NewsArticle) {
    setEditingArticle(article);
    setTitle(article.title);
    setCategoryId(String(article.categoryId));
    setContent(article.content);
    setImageFile(null);
    setImagePreview(resolveImageUrl(article.image));
    setErrors([]);
    setFlash(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingArticle(null);
    setTitle("");
    setCategoryId("");
    setContent("");
    setImageFile(null);
    setImagePreview(null);
    setErrors([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    if (!file) {
      setImagePreview(editingArticle ? resolveImageUrl(editingArticle.image) : null);
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImagePreview(typeof ev.target?.result === "string" ? ev.target.result : null);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFlash(null);

    const validationErrors: string[] = [];
    if (title.trim().length < 5) validationErrors.push("Headline title must be at least 5 characters.");
    if (!categoryId) validationErrors.push("Please select a category.");
    if (content.trim().length < 20) validationErrors.push("Article content must be at least 20 characters.");

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors([]);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("category", categoryId);
      formData.append("content", content.trim());
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const res = editingArticle
        ? await clientFetch<{ message: string }>(`/reporter/news/${editingArticle.newsId}`, {
            method: "PUT",
            body: formData,
          })
        : await clientFetch<{ message: string }>("/reporter/news", {
            method: "POST",
            body: formData,
          });

      await refreshDashboard();
      resetForm();
      setFlash(res.message);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : "Failed to save article."]);
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!confirmDeleteTarget) return;
    setDeleting(true);
    setErrors([]);
    setFlash(null);
    try {
      const res = await clientFetch<{ message: string }>(
        `/reporter/news/${confirmDeleteTarget.newsId}`,
        { method: "DELETE" }
      );
      if (editingArticle?.newsId === confirmDeleteTarget.newsId) {
        resetForm();
      }
      setConfirmDeleteTarget(null);
      await refreshDashboard();
      setFlash(res.message);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : "Failed to delete article."]);
      setConfirmDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="section-heading">
        <h2>
          <PenSquare size={22} /> Reporter Dashboard
        </h2>
        <span className="badge badge-primary">Reporter Workspace</span>
      </div>

      {/* Summary Stats */}
      <div className="stats-grid-5">
        <div className="stat-card">
          <div className="stat-value">{data.stats.total}</div>
          <div className="stat-label">Submitted</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.stats.pending}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.stats.approved}</div>
          <div className="stat-label">Approved</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.stats.published}</div>
          <div className="stat-label">Published</div>
        </div>
        <div className="stat-card stat-red">
          <div className="stat-value">{data.stats.rejected}</div>
          <div className="stat-label">Rejected</div>
        </div>
      </div>

      {flash && <div className="alert alert-success">{flash}</div>}

      <div className="dashboard-split">
        {/* Submit / Edit Form */}
        <div className="card">
          <div className="card-header card-header-navy">
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
              <FilePlus2 size={16} />
              {editingArticle
                ? `Edit & Resubmit Article #${editingArticle.newsId}`
                : "Submit New News Article"}
            </span>
            {editingArticle && (
              <button type="button" onClick={resetForm} className="btn btn-sm btn-light">
                Cancel Edit
              </button>
            )}
          </div>
          <div className="card-body">
            <div className="alert alert-info" style={{ fontSize: "0.84rem", padding: "0.55rem 0.75rem" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <Info size={15} /> All submitted articles enter <strong>Pending</strong> status and
                require Admin approval before publishing.
              </span>
            </div>

            {errors.length > 0 && (
              <div className="alert alert-danger" style={{ display: "block", fontSize: "0.86rem" }}>
                {errors.map((err, i) => (
                  <div key={i}>{err}</div>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="newsTitle" className="form-label">
                  Article Headline
                </label>
                <input
                  id="newsTitle"
                  type="text"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter concise, factual headline"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="newsCategory" className="form-label">
                  Category
                </label>
                <select
                  id="newsCategory"
                  className="form-select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  <option value="">-- Select Category --</option>
                  {data.categories.map((cat) => (
                    <option key={cat.categoryId} value={cat.categoryId}>
                      {cat.categoryName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="newsImage" className="form-label">
                  Article Image (Optional)
                </label>
                <input
                  ref={fileInputRef}
                  id="newsImage"
                  type="file"
                  className="form-control"
                  accept=".png,.jpg,.jpeg,.gif,.webp,.svg"
                  onChange={handleImageChange}
                />
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                  Supported: PNG, JPG, JPEG, GIF, WEBP, SVG (max 5 MB).
                </div>
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Article preview"
                    style={{
                      maxHeight: "150px",
                      maxWidth: "100%",
                      borderRadius: "0.3rem",
                      border: "1px solid var(--border-subtle)",
                      marginTop: "0.5rem",
                      objectFit: "cover",
                    }}
                  />
                )}
              </div>

              <div className="form-group" style={{ marginBottom: "1rem" }}>
                <label htmlFor="newsContent" className="form-label">
                  Full Article Content
                </label>
                <textarea
                  id="newsContent"
                  className="form-control"
                  rows={7}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write the complete news report..."
                  required
                />
              </div>

              <button type="submit" disabled={submitting} className="btn btn-navy" style={{ width: "100%" }}>
                <Send size={15} />{" "}
                {submitting
                  ? "Submitting..."
                  : editingArticle
                    ? "Resubmit for Review"
                    : "Submit for Admin Review"}
              </button>
            </form>
          </div>
        </div>

        {/* Articles Table & Notifications */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
          <div className="card">
            <div className="card-header card-header-navy">
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <ListChecks size={16} /> My Submitted Articles &amp; Status
              </span>
            </div>
            <div className="table-responsive">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Headline</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.articles.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: "1.5rem" }}>
                        You have not submitted any articles yet. Use the form on the left to submit your first story.
                      </td>
                    </tr>
                  ) : (
                    data.articles.map((art) => {
                      const editable = art.status === "Pending" || art.status === "Rejected";
                      return (
                        <tr key={art.newsId}>
                          <td>
                            <img
                              src={resolveImageUrl(art.image)}
                              alt={art.title}
                              className="table-thumb"
                            />
                          </td>
                          <td style={{ fontWeight: 600, color: "var(--brand-navy)" }}>{art.title}</td>
                          <td>
                            <span className="badge badge-outline">{art.categoryName}</span>
                          </td>
                          <td style={{ fontSize: "0.82rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                            {formatDate(art.date)}
                          </td>
                          <td>{renderStatusBadge(art.status)}</td>
                          <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: "0.3rem" }}>
                              <Link
                                href={`/news/${art.newsId}`}
                                className="btn btn-sm btn-outline-navy"
                                title="Preview"
                              >
                                <Eye size={13} />
                              </Link>
                              {editable && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => startEdit(art)}
                                    className="btn btn-sm btn-outline-secondary"
                                    title="Edit"
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteTarget(art)}
                                    className="btn btn-sm btn-outline-danger"
                                    title="Delete"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header" style={{ backgroundColor: "var(--surface-muted)", color: "var(--brand-navy)" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <Bell size={15} color="#C8102E" /> Recent Approval &amp; Rejection Updates
              </span>
            </div>
            {data.notifications.length === 0 ? (
              <div style={{ padding: "1rem", color: "var(--text-muted)", fontSize: "0.88rem" }}>
                No editorial review updates yet.
              </div>
            ) : (
              <div className="list-group">
                {data.notifications.map((nt) => (
                  <div key={nt.notificationId} className="list-item" style={{ padding: "0.7rem 1rem" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "0.25rem",
                      }}
                    >
                      <span className={`badge ${nt.status === "Unread" ? "badge-red" : "badge-secondary"}`}>
                        {nt.status}
                      </span>
                      <span className="news-meta">{formatDateTime(nt.date)}</span>
                    </div>
                    <div style={{ fontSize: "0.88rem" }}>{nt.message}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {confirmDeleteTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-dialog">
            <div className="modal-header">
              <span>Delete Draft Submission</span>
            </div>
            <div className="modal-body">
              Are you sure you want to delete <strong>{confirmDeleteTarget.title}</strong>? This action cannot be undone.
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setConfirmDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
