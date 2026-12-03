"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  FolderPlus,
  Megaphone,
  MessageSquare,
  Newspaper,
  Send,
  Shield,
  Tags,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { clientFetch, formatDate, formatDateTime, truncateText } from "@/lib/api";
import type { AdminDashboardData, NewsStatus, UserRole } from "@/types/portal";

type AdminTab = "news" | "users" | "categories" | "comments" | "notifications";
type StatusFilter = "All" | NewsStatus;

interface AdminDashboardClientProps {
  initialData: AdminDashboardData;
  currentAdminId: number;
  initialTab?: AdminTab;
  initialStatus?: StatusFilter;
}

function renderStatusBadge(status: NewsStatus) {
  if (status === "Published") return <span className="badge badge-success">Published</span>;
  if (status === "Approved") return <span className="badge badge-primary">Approved</span>;
  if (status === "Rejected") return <span className="badge badge-red">Rejected</span>;
  return <span className="badge badge-warning">Pending</span>;
}

function renderRoleBadge(role: UserRole) {
  const badgeClass =
    role === "admin" ? "badge-red" : role === "reporter" ? "badge-primary" : "badge-success";
  return (
    <span className={`badge ${badgeClass}`} style={{ textTransform: "uppercase" }}>
      {role}
    </span>
  );
}

export default function AdminDashboardClient({
  initialData,
  currentAdminId,
  initialTab = "news",
  initialStatus = "All",
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [data, setData] = useState<AdminDashboardData>(initialData);
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatus);

  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create User form state
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("user");
  const [roleDrafts, setRoleDrafts] = useState<Record<number, UserRole>>(() => {
    const map: Record<number, UserRole> = {};
    for (const u of initialData.users) map[u.userId] = u.role;
    return map;
  });

  // Create Category form state
  const [categoryName, setCategoryName] = useState("");

  // Send Notification form state
  const [targetUserId, setTargetUserId] = useState("all");
  const [notifMessage, setNotifMessage] = useState("");

  // Modal & loading states (replaces browser window.confirm / window.prompt)
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{ newsId: number; title: string } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  async function refreshDashboard(nextStatus: StatusFilter = statusFilter) {
    const query = nextStatus !== "All" ? `?status=${encodeURIComponent(nextStatus)}` : "";
    const fresh = await clientFetch<AdminDashboardData>(`/admin/dashboard${query}`);
    setData(fresh);
    const nextDrafts: Record<number, UserRole> = {};
    for (const u of fresh.users) nextDrafts[u.userId] = u.role;
    setRoleDrafts(nextDrafts);
  }

  function switchTab(tab: AdminTab) {
    setActiveTab(tab);
    setFlash(null);
    setError(null);
    router.replace(`/admin/dashboard?tab=${tab}${tab === "news" && statusFilter !== "All" ? `&status=${statusFilter}` : ""}`, {
      scroll: false,
    });
  }

  async function handleFilterChange(next: StatusFilter) {
    setStatusFilter(next);
    setError(null);
    await refreshDashboard(next);
    router.replace(`/admin/dashboard?tab=news&status=${next}`, { scroll: false });
  }

  async function handleNewsStatus(
    newsId: number,
    action: "approve" | "publish" | "approve_publish" | "reject",
    reasonText = ""
  ) {
    setBusyKey(`news-${newsId}-${action}`);
    setFlash(null);
    setError(null);
    try {
      const res = await clientFetch<{ message: string }>(`/admin/news/${newsId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ action, reason: reasonText }),
      });
      await refreshDashboard();
      setFlash(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update article status.");
    } finally {
      setBusyKey(null);
    }
  }

  function requestDeleteNews(newsId: number, title: string) {
    setConfirmModal({
      title: "Delete Article",
      message: `Permanently delete article "${title}"?`,
      confirmLabel: "Delete Article",
      onConfirm: async () => {
        const res = await clientFetch<{ message: string }>(`/admin/news/${newsId}`, {
          method: "DELETE",
        });
        await refreshDashboard();
        setFlash(res.message);
      },
    });
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setFlash(null);
    setError(null);
    try {
      const res = await clientFetch<{ message: string }>("/admin/users", {
        method: "POST",
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          username: newUsername,
          password: newPassword,
          role: newRole,
        }),
      });
      setNewName("");
      setNewEmail("");
      setNewUsername("");
      setNewPassword("");
      setNewRole("user");
      await refreshDashboard();
      setFlash(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create user.");
    }
  }

  async function handleUpdateUserRole(userId: number) {
    setFlash(null);
    setError(null);
    try {
      const res = await clientFetch<{ message: string }>(`/admin/users/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: roleDrafts[userId] }),
      });
      await refreshDashboard();
      setFlash(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role.");
    }
  }

  function requestDeleteUser(userId: number, username: string) {
    setConfirmModal({
      title: "Delete User",
      message: `Delete user account "${username}" and all their articles/comments?`,
      confirmLabel: "Delete User",
      onConfirm: async () => {
        const res = await clientFetch<{ message: string }>(`/admin/users/${userId}`, {
          method: "DELETE",
        });
        await refreshDashboard();
        setFlash(res.message);
      },
    });
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setFlash(null);
    setError(null);
    try {
      const res = await clientFetch<{ message: string }>("/admin/categories", {
        method: "POST",
        body: JSON.stringify({ categoryName }),
      });
      setCategoryName("");
      await refreshDashboard();
      router.refresh();
      setFlash(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add category.");
    }
  }

  function requestDeleteCategory(categoryId: number, name: string) {
    setConfirmModal({
      title: "Delete Category",
      message: `Delete category "${name}"?`,
      confirmLabel: "Delete Category",
      onConfirm: async () => {
        const res = await clientFetch<{ message: string }>(`/admin/categories/${categoryId}`, {
          method: "DELETE",
        });
        await refreshDashboard();
        router.refresh();
        setFlash(res.message);
      },
    });
  }

  function requestDeleteComment(commentId: number) {
    setConfirmModal({
      title: "Remove Comment",
      message: `Remove reader comment #${commentId}?`,
      confirmLabel: "Remove Comment",
      onConfirm: async () => {
        const res = await clientFetch<{ message: string }>(`/admin/comments/${commentId}`, {
          method: "DELETE",
        });
        await refreshDashboard();
        setFlash(res.message);
      },
    });
  }

  async function handleSendNotification(e: React.FormEvent) {
    e.preventDefault();
    setFlash(null);
    setError(null);
    try {
      const res = await clientFetch<{ message: string }>("/admin/notifications", {
        method: "POST",
        body: JSON.stringify({ targetUserId, message: notifMessage }),
      });
      setNotifMessage("");
      setTargetUserId("all");
      await refreshDashboard();
      router.refresh();
      setFlash(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send notification.");
    }
  }

  async function handleDeleteNotification(notificationId: number) {
    setFlash(null);
    setError(null);
    try {
      const res = await clientFetch<{ message: string }>(`/admin/notifications/${notificationId}`, {
        method: "DELETE",
      });
      await refreshDashboard();
      router.refresh();
      setFlash(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete notification.");
    }
  }

  return (
    <div>
      <div className="section-heading">
        <h2>
          <Shield size={22} /> Admin Control Dashboard
        </h2>
        <span className="badge badge-red">Chief Editor</span>
      </div>

      {/* Dashboard Statistics */}
      <div className="stats-grid-4">
        <div className="stat-card">
          <div className="stat-value">{data.stats.totalUsers}</div>
          <div className="stat-label">Total Users</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.stats.totalArticles}</div>
          <div className="stat-label">Total Articles</div>
        </div>
        <div className="stat-card stat-red">
          <div className="stat-value">{data.stats.pendingArticles}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.stats.publishedArticles}</div>
          <div className="stat-label">Published Live</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.stats.approvedArticles}</div>
          <div className="stat-label">Approved Queue</div>
        </div>
        <div className="stat-card stat-red">
          <div className="stat-value">{data.stats.rejectedArticles}</div>
          <div className="stat-label">Rejected</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.stats.totalCategories}</div>
          <div className="stat-label">Categories</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.stats.totalComments}</div>
          <div className="stat-label">Comments</div>
        </div>
      </div>

      {flash && <div className="alert alert-success">{flash}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      {/* Admin Section Tabs */}
      <div className="tabs-bar" role="tablist">
        <button
          type="button"
          className={`tab-btn ${activeTab === "news" ? "active" : ""}`}
          onClick={() => switchTab("news")}
        >
          <Newspaper size={15} /> News &amp; Publishing
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "users" ? "active" : ""}`}
          onClick={() => switchTab("users")}
        >
          <Users size={15} /> Users
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "categories" ? "active" : ""}`}
          onClick={() => switchTab("categories")}
        >
          <Tags size={15} /> Categories
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "comments" ? "active" : ""}`}
          onClick={() => switchTab("comments")}
        >
          <MessageSquare size={15} /> Comments
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "notifications" ? "active" : ""}`}
          onClick={() => switchTab("notifications")}
        >
          <Megaphone size={15} /> Notifications
        </button>
      </div>

      {/* 1. News Review & Publishing */}
      {activeTab === "news" && (
        <div className="card">
          <div className="card-header" style={{ backgroundColor: "#ffffff" }}>
            <span style={{ fontWeight: 700, color: "var(--brand-navy)", fontSize: "1.05rem" }}>
              Submitted &amp; Published Articles
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
              {(["All", "Pending", "Approved", "Published", "Rejected"] as StatusFilter[]).map((st) => {
                const isSelected = statusFilter === st;
                const cls = isSelected
                  ? st === "All"
                    ? "btn-navy"
                    : st === "Pending"
                      ? "btn-warning"
                      : st === "Approved"
                        ? "btn-primary"
                        : st === "Published"
                          ? "btn-success"
                          : "btn-danger"
                  : st === "All"
                    ? "btn-outline-navy"
                    : "btn-outline-secondary";
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleFilterChange(st)}
                    className={`btn btn-sm ${cls}`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="table-responsive">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Headline</th>
                  <th>Author</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Moderation Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.articles.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", color: "var(--text-muted)", padding: "1.5rem" }}>
                      No articles found for this status filter.
                    </td>
                  </tr>
                ) : (
                  data.articles.map((a) => (
                    <tr key={a.newsId}>
                      <td style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>#{a.newsId}</td>
                      <td style={{ fontWeight: 600, color: "var(--brand-navy)" }}>{a.title}</td>
                      <td style={{ fontSize: "0.86rem" }}>{a.authorName}</td>
                      <td>
                        <span className="badge badge-outline">{a.categoryName}</span>
                      </td>
                      <td style={{ fontSize: "0.82rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                        {formatDate(a.date)}
                      </td>
                      <td>{renderStatusBadge(a.status)}</td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", gap: "0.3rem", alignItems: "center" }}>
                          <Link
                            href={`/news/${a.newsId}`}
                            className="btn btn-sm btn-outline-navy"
                            title="Preview"
                          >
                            <Eye size={13} />
                          </Link>

                          {a.status === "Pending" && (
                            <>
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleNewsStatus(a.newsId, "approve")}
                                className="btn btn-sm btn-outline-primary"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleNewsStatus(a.newsId, "approve_publish")}
                                className="btn btn-sm btn-success"
                              >
                                Approve &amp; Publish
                              </button>
                            </>
                          )}

                          {a.status === "Approved" && (
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() => handleNewsStatus(a.newsId, "publish")}
                              className="btn btn-sm btn-success"
                            >
                              Publish Live
                            </button>
                          )}

                          {a.status !== "Rejected" && (
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() => {
                                setRejectTarget({ newsId: a.newsId, title: a.title });
                                setRejectReason("");
                              }}
                              className="btn btn-sm btn-outline-danger"
                            >
                              Reject
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={busyKey !== null}
                            onClick={() => requestDeleteNews(a.newsId, a.title)}
                            className="btn btn-sm btn-outline-secondary"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Users Management */}
      {activeTab === "users" && (
        <div className="dashboard-split-4-8">
          <div className="card">
            <div className="card-header card-header-navy">
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <UserPlus size={15} /> Create User / Reporter
              </span>
            </div>
            <div className="card-body">
              <form onSubmit={handleCreateUser}>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control form-control-sm"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Username</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input
                    type="password"
                    className="form-control form-control-sm"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: "1rem" }}>
                  <label className="form-label">Role</label>
                  <select
                    className="form-select form-select-sm"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                  >
                    <option value="user">Reader (user)</option>
                    <option value="reporter">Reporter</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-navy btn-sm" style={{ width: "100%" }}>
                  Create Account
                </button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-header" style={{ backgroundColor: "#ffffff", color: "var(--brand-navy)" }}>
              Registered Users
            </div>
            <div className="table-responsive">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Articles</th>
                    <th style={{ textAlign: "right" }}>Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr key={u.userId}>
                      <td style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>#{u.userId}</td>
                      <td style={{ fontWeight: 600 }}>{u.name}</td>
                      <td>
                        <code>{u.username}</code>
                      </td>
                      <td style={{ fontSize: "0.84rem" }}>{u.email}</td>
                      <td>{renderRoleBadge(u.role)}</td>
                      <td style={{ fontSize: "0.86rem" }}>{u.articleCount ?? 0}</td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        {u.userId !== currentAdminId ? (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                            <select
                              className="form-select form-select-sm"
                              style={{ width: "auto" }}
                              value={roleDrafts[u.userId] || u.role}
                              onChange={(e) =>
                                setRoleDrafts((prev) => ({
                                  ...prev,
                                  [u.userId]: e.target.value as UserRole,
                                }))
                              }
                            >
                              <option value="user">user</option>
                              <option value="reporter">reporter</option>
                              <option value="admin">admin</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleUpdateUserRole(u.userId)}
                              className="btn btn-sm btn-outline-navy"
                            >
                              Update
                            </button>
                            <button
                              type="button"
                              onClick={() => requestDeleteUser(u.userId, u.username)}
                              className="btn btn-sm btn-outline-danger"
                              title="Delete user"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: "var(--text-muted)", fontSize: "0.82rem", fontStyle: "italic" }}>
                            Current Session
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. Categories Management */}
      {activeTab === "categories" && (
        <div className="dashboard-split-4-8">
          <div className="card">
            <div className="card-header card-header-navy">
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <FolderPlus size={15} /> Add Category
              </span>
            </div>
            <div className="card-body">
              <form onSubmit={handleCreateCategory}>
                <div className="form-group" style={{ marginBottom: "1rem" }}>
                  <label className="form-label">Category Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Health"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-navy" style={{ width: "100%" }}>
                  Add Category
                </button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-header" style={{ backgroundColor: "#ffffff", color: "var(--brand-navy)" }}>
              News Categories
            </div>
            <div className="table-responsive">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Category Name</th>
                    <th>Assigned Articles</th>
                    <th style={{ textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.categories.map((c) => (
                    <tr key={c.categoryId}>
                      <td style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>#{c.categoryId}</td>
                      <td style={{ fontWeight: 600 }}>{c.categoryName}</td>
                      <td>
                        <span className="badge badge-outline">{c.articleCount} article(s)</span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() => requestDeleteCategory(c.categoryId, c.categoryName)}
                          className="btn btn-sm btn-outline-danger"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. Comments Moderation */}
      {activeTab === "comments" && (
        <div className="card">
          <div className="card-header" style={{ backgroundColor: "#ffffff", color: "var(--brand-navy)" }}>
            All Reader Comments
          </div>
          <div className="table-responsive">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>User</th>
                  <th>Article</th>
                  <th>Comment</th>
                  <th>Date</th>
                  <th style={{ textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.comments.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: "1.5rem" }}>
                      No reader comments recorded yet.
                    </td>
                  </tr>
                ) : (
                  data.comments.map((cm) => (
                    <tr key={cm.commentId}>
                      <td style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>#{cm.commentId}</td>
                      <td style={{ fontSize: "0.84rem" }}>
                        <strong>{cm.commenterName}</strong>
                        <br />
                        <code>{cm.commenterUsername}</code>
                      </td>
                      <td style={{ fontSize: "0.84rem" }}>
                        <Link href={`/news/${cm.newsId}`} style={{ color: "var(--brand-navy)" }}>
                          {truncateText(cm.newsTitle || "", 45)}
                        </Link>
                      </td>
                      <td style={{ fontSize: "0.86rem" }}>{cm.comment}</td>
                      <td style={{ fontSize: "0.82rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                        {formatDateTime(cm.date)}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() => requestDeleteComment(cm.commentId)}
                          className="btn btn-sm btn-outline-danger"
                          title="Delete comment"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Notifications & Breaking News Broadcast */}
      {activeTab === "notifications" && (
        <div className="dashboard-split">
          <div className="card">
            <div className="card-header card-header-red">
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <Megaphone size={15} /> Send Important / Breaking News Alert
              </span>
            </div>
            <div className="card-body">
              <form onSubmit={handleSendNotification}>
                <div className="form-group">
                  <label className="form-label">Recipient</label>
                  <select
                    className="form-select"
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                  >
                    <option value="all">All Users — Public Breaking News Banner</option>
                    {data.users.map((u) => (
                      <option key={u.userId} value={String(u.userId)}>
                        {u.name} ({u.username} - {u.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: "1rem" }}>
                  <label className="form-label">Notification Message</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    placeholder="BREAKING NEWS: Enter important announcement..."
                    value={notifMessage}
                    onChange={(e) => setNotifMessage(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-red" style={{ width: "100%" }}>
                  <Send size={15} /> Send Notification
                </button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-header" style={{ backgroundColor: "#ffffff", color: "var(--brand-navy)" }}>
              Recent Notifications Log
            </div>
            <div className="table-responsive">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>Target</th>
                    <th>Message</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Delete</th>
                  </tr>
                </thead>
                <tbody>
                  {data.notifications.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: "center", color: "var(--text-muted)", padding: "1.5rem" }}>
                        No notifications logged.
                      </td>
                    </tr>
                  ) : (
                    data.notifications.map((nt) => (
                      <tr key={nt.notificationId}>
                        <td>
                          {nt.userId === null ? (
                            <span className="badge badge-red">ALL USERS (BREAKING)</span>
                          ) : (
                            <span className="badge badge-outline">{nt.targetUsername || `User #${nt.userId}`}</span>
                          )}
                        </td>
                        <td style={{ fontSize: "0.86rem" }}>{nt.message}</td>
                        <td style={{ fontSize: "0.82rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                          {formatDateTime(nt.date)}
                        </td>
                        <td>
                          <span className={`badge ${nt.status === "Unread" ? "badge-warning" : "badge-secondary"}`}>
                            {nt.status}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={() => handleDeleteNotification(nt.notificationId)}
                            className="btn btn-sm btn-outline-danger"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Reject Article Modal */}
      {rejectTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-dialog" style={{ borderTopColor: "var(--brand-red)" }}>
            <div className="modal-header">
              <span>Reject Article</span>
            </div>
            <div className="modal-body">
              <p style={{ marginTop: 0 }}>
                Rejecting: <strong>{rejectTarget.title}</strong>
              </p>
              <label htmlFor="rejectReasonInput" className="form-label">
                Rejection Reason (Optional)
              </label>
              <textarea
                id="rejectReasonInput"
                className="form-control"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain what needs verification or revision..."
              />
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setRejectTarget(null)}
                disabled={busyKey !== null}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                disabled={busyKey !== null}
                onClick={async () => {
                  const target = rejectTarget;
                  const reason = rejectReason.trim();
                  setRejectTarget(null);
                  await handleNewsStatus(target.newsId, "reject", reason);
                }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-dialog" style={{ borderTopColor: "var(--brand-red)" }}>
            <div className="modal-header">
              <span>{confirmModal.title}</span>
            </div>
            <div className="modal-body">{confirmModal.message}</div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setConfirmModal(null)}
                disabled={busyKey === "modal-confirm"}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                disabled={busyKey === "modal-confirm"}
                onClick={async () => {
                  const action = confirmModal.onConfirm;
                  setBusyKey("modal-confirm");
                  setFlash(null);
                  setError(null);
                  try {
                    await action();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Action failed.");
                  } finally {
                    setBusyKey(null);
                    setConfirmModal(null);
                  }
                }}
              >
                {busyKey === "modal-confirm" ? "Working..." : confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
