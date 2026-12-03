"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound, LogIn, ShieldCheck } from "lucide-react";
import { clientFetch } from "@/lib/api";
import type { User } from "@/types/portal";

interface LoginClientProps {
  registeredSuccess?: boolean;
}

const DEMO_ACCOUNTS = [
  {
    roleLabel: "ADMIN",
    badgeClass: "badge-red",
    username: "admin",
    password: "admin123",
    description: "Approve, publish, reject news, manage users & categories",
  },
  {
    roleLabel: "REPORTER",
    badgeClass: "badge-primary",
    username: "reporter",
    password: "reporter123",
    description: "Submit articles, upload images, track approval status",
  },
  {
    roleLabel: "USER",
    badgeClass: "badge-success",
    username: "user",
    password: "user123",
    description: "Browse news, search & filter, post comments",
  },
];

export default function LoginClient({ registeredSuccess }: LoginClientProps) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!identifier.trim() || !password) {
      setError("Please enter both username/email and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await clientFetch<{ message: string; redirectTo: string; user: User }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ identifier: identifier.trim(), password }),
        }
      );
      window.location.assign(res.redirectTo || "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
      setLoading(false);
    }
  }

  return (
    <div className="auth-grid">
      <div className="auth-card">
        <div style={{ textAlign: "center", marginBottom: "1.4rem" }}>
          <ShieldCheck size={34} color="#0B2545" />
          <h2 className="headline-serif" style={{ color: "var(--brand-navy)", margin: "0.4rem 0 0.25rem" }}>
            Portal Login
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", margin: 0 }}>
            Sign in as Reader, Reporter, or Administrator
          </p>
        </div>

        {registeredSuccess && (
          <div className="alert alert-success">
            Registration successful! You can now log in with your credentials.
          </div>
        )}

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="loginIdentifier" className="form-label">
              Username or Email
            </label>
            <input
              id="loginIdentifier"
              type="text"
              className="form-control"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Enter username or email"
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: "1.25rem" }}>
            <label htmlFor="loginPassword" className="form-label">
              Password
            </label>
            <input
              id="loginPassword"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn btn-navy" style={{ width: "100%", padding: "0.58rem" }}>
            <LogIn size={16} /> {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div
          style={{
            textAlign: "center",
            marginTop: "1rem",
            paddingTop: "0.9rem",
            borderTop: "1px solid var(--border-subtle)",
            fontSize: "0.88rem",
          }}
        >
          New reader?{" "}
          <Link href="/register" style={{ fontWeight: 600, color: "var(--brand-red)" }}>
            Create an account
          </Link>
        </div>
      </div>

      {/* Demo Credentials Card */}
      <div className="card">
        <div className="card-header card-header-navy">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
            <KeyRound size={16} /> Demo Login Credentials (For Testing)
          </span>
        </div>
        <div className="card-body">
          <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", marginTop: 0 }}>
            Use these pre-seeded accounts to test each role&apos;s permissions and workflow:
          </p>

          <div className="list-group">
            {DEMO_ACCOUNTS.map((acc) => (
              <div
                key={acc.username}
                className="list-item"
                style={{
                  paddingLeft: 0,
                  paddingRight: 0,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                }}
              >
                <div>
                  <span className={`badge ${acc.badgeClass}`} style={{ marginRight: "0.4rem" }}>
                    {acc.roleLabel}
                  </span>
                  <strong>{acc.username}</strong> / <code>{acc.password}</code>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                    {acc.description}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-navy"
                  onClick={() => {
                    setIdentifier(acc.username);
                    setPassword(acc.password);
                    setError(null);
                  }}
                >
                  Fill
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
