"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, UserPlus } from "lucide-react";
import { clientFetch } from "@/lib/api";

export default function RegisterClient() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationErrors: string[] = [];

    if (name.trim().length < 2) {
      validationErrors.push("Full name must be at least 2 characters.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      validationErrors.push("Enter a valid email address.");
    }
    if (!/^[A-Za-z0-9_]{3,30}$/.test(username.trim())) {
      validationErrors.push("Username must be 3-30 characters (letters, numbers, underscores).");
    }
    if (password.length < 6) {
      validationErrors.push("Password must be at least 6 characters.");
    }
    if (password !== confirmPassword) {
      validationErrors.push("Passwords do not match.");
    }

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors([]);
    setLoading(true);
    try {
      await clientFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          username: username.trim(),
          password,
          confirmPassword,
        }),
      });
      router.push("/login?registered=1");
    } catch (err) {
      setErrors([err instanceof Error ? err.message : "Registration failed."]);
      setLoading(false);
    }
  }

  return (
    <div className="auth-single">
      <div className="auth-card">
        <div style={{ textAlign: "center", marginBottom: "1.35rem" }}>
          <UserPlus size={34} color="#0B2545" />
          <h2 className="headline-serif" style={{ color: "var(--brand-navy)", margin: "0.4rem 0 0.25rem" }}>
            Create Reader Account
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", margin: 0 }}>
            Register to comment on articles and receive news updates.
          </p>
        </div>

        {errors.length > 0 && (
          <div className="alert alert-danger" style={{ display: "block" }}>
            {errors.map((err, i) => (
              <div key={i}>{err}</div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="regName" className="form-label">
              Full Name
            </label>
            <input
              id="regName"
              type="text"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ananya Rao"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="regEmail" className="form-label">
              Email Address
            </label>
            <input
              id="regEmail"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="regUsername" className="form-label">
              Username
            </label>
            <input
              id="regUsername"
              type="text"
              className="form-control"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="letters, numbers, underscores"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="regPassword" className="form-label">
              Password
            </label>
            <input
              id="regPassword"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: "1.25rem" }}>
            <label htmlFor="regConfirmPassword" className="form-label">
              Confirm Password
            </label>
            <input
              id="regConfirmPassword"
              type="password"
              className="form-control"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn btn-navy" style={{ width: "100%", padding: "0.58rem" }}>
            <CheckCircle2 size={16} /> {loading ? "Creating Account..." : "Register Account"}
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
          Already have an account?{" "}
          <Link href="/login" style={{ fontWeight: 600, color: "var(--brand-red)" }}>
            Log in here
          </Link>
        </div>
      </div>
    </div>
  );
}
