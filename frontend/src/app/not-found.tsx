import React from "react";
import Link from "next/link";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <div style={{ textAlign: "center", padding: "3.5rem 1rem" }}>
      <h1
        className="headline-serif"
        style={{ fontSize: "3.5rem", color: "var(--brand-red)", margin: "0 0 0.5rem" }}
      >
        404
      </h1>
      <p style={{ fontSize: "1.15rem", color: "var(--text-muted)", margin: "0 0 1.5rem" }}>
        The requested news page or resource could not be found.
      </p>
      <Link href="/" className="btn btn-navy">
        <Home size={15} /> Return to Home Page
      </Link>
    </div>
  );
}
