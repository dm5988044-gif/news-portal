"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, UserCheck, Zap } from "lucide-react";
import { clientFetch, formatDateTime } from "@/lib/api";
import type { NotificationRecord, User } from "@/types/portal";

interface NotificationsClientProps {
  currentUser: User | null;
  initialPersonal: NotificationRecord[];
  breaking: NotificationRecord[];
}

export default function NotificationsClient({
  currentUser,
  initialPersonal,
  breaking,
}: NotificationsClientProps) {
  const router = useRouter();
  const [personal, setPersonal] = useState<NotificationRecord[]>(initialPersonal);
  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | "all" | null>(null);

  const hasUnread = personal.some((n) => n.status === "Unread");

  async function markRead(notificationId: number) {
    setBusyId(notificationId);
    setError(null);
    setFlash(null);
    try {
      const res = await clientFetch<{ message: string }>(`/notifications/${notificationId}/read`, {
        method: "POST",
      });
      setPersonal((prev) =>
        prev.map((n) => (n.notificationId === notificationId ? { ...n, status: "Read" } : n))
      );
      setFlash(res.message);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update notification.");
    } finally {
      setBusyId(null);
    }
  }

  async function markAllRead() {
    setBusyId("all");
    setError(null);
    setFlash(null);
    try {
      const res = await clientFetch<{ message: string }>("/notifications/read-all", {
        method: "POST",
      });
      setPersonal((prev) => prev.map((n) => ({ ...n, status: "Read" })));
      setFlash(res.message);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update notifications.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="section-heading">
        <h2>
          <Bell size={22} color="#C8102E" /> Notifications &amp; Breaking News
        </h2>
      </div>

      {flash && <div className="alert alert-success">{flash}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      {currentUser && (
        <div className="card" style={{ marginBottom: "1.5rem" }}>
          <div className="card-header card-header-navy">
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
              <UserCheck size={16} /> Your Account Notifications
            </span>
            {hasUnread && (
              <button
                type="button"
                disabled={busyId === "all"}
                onClick={markAllRead}
                className="btn btn-sm btn-light"
              >
                {busyId === "all" ? "Updating..." : "Mark All as Read"}
              </button>
            )}
          </div>

          {personal.length === 0 ? (
            <div style={{ padding: "1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
              No personal notifications at this time.
            </div>
          ) : (
            <div className="list-group">
              {personal.map((nt) => {
                const unread = nt.status === "Unread";
                return (
                  <div
                    key={nt.notificationId}
                    className={`list-item ${unread ? "list-item-unread" : ""}`}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "1rem",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                        <span className={`badge ${unread ? "badge-red" : "badge-secondary"}`}>
                          {unread ? "NEW" : "READ"}
                        </span>
                        <span className="news-meta">{formatDateTime(nt.date)}</span>
                      </div>
                      <p style={{ margin: 0, fontWeight: unread ? 600 : 400 }}>{nt.message}</p>
                    </div>
                    {unread && (
                      <button
                        type="button"
                        disabled={busyId === nt.notificationId}
                        onClick={() => markRead(nt.notificationId)}
                        className="btn btn-sm btn-outline-navy"
                        style={{ whiteSpace: "nowrap" }}
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="card">
        <div className="card-header card-header-red">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
            <Zap size={16} /> Breaking News &amp; Portal Announcements
          </span>
        </div>
        {breaking.length === 0 ? (
          <div style={{ padding: "1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
            No breaking news announcements right now.
          </div>
        ) : (
          <div className="list-group">
            {breaking.map((nt) => (
              <div key={nt.notificationId} className="list-item">
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                  <span className="badge badge-red">IMPORTANT</span>
                  <span className="news-meta">{formatDateTime(nt.date)}</span>
                </div>
                <p style={{ margin: 0, fontWeight: 500 }}>{nt.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
