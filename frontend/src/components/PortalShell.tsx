"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  ChevronDown,
  Filter,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Newspaper,
  PenSquare,
  Search,
  Shield,
  UserPlus,
  X,
  Zap,
} from "lucide-react";
import { clientFetch } from "@/lib/api";
import type { Category, NotificationRecord, User } from "@/types/portal";

interface PortalShellProps {
  user: User | null;
  unreadCount: number;
  categories: Category[];
  latestBreaking: NotificationRecord | null;
  editionDate: string;
  children: React.ReactNode;
}

export default function PortalShell({
  user,
  unreadCount,
  categories,
  latestBreaking,
  editionDate,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const dropdownRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await clientFetch("/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors and force clean reload to reset session state
    } finally {
      setLoggingOut(false);
      window.location.assign("/login");
    }
  }

  return (
    <div className="portal-shell">
      {/* Top Edition Bar */}
      <div className="edition-bar">
        <div className="container edition-bar-inner">
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.25rem" }}>
            <Calendar size={13} />
            <span>{editionDate}</span>
            <span className="edition-sep">|</span>
            <span>Digital Edition</span>
          </div>
          <div>
            {user ? (
              <span>
                Signed in as <strong>{user.name}</strong>{" "}
                <span className="badge badge-red" style={{ textTransform: "uppercase", marginLeft: "0.3rem" }}>
                  {user.role}
                </span>
              </span>
            ) : (
              <span>Trusted Reporting &bull; Verified News</span>
            )}
          </div>
        </div>
      </div>

      {/* Newspaper Masthead */}
      <header className="masthead">
        <div className="container masthead-inner">
          <div>
            <Link href="/" className="masthead-title">
              THE DAILY <span>CHRONICLE</span>
            </Link>
            <div className="masthead-subtitle">
              Online News Portal &bull; Next.js, Node.js &amp; Neon PostgreSQL
            </div>
          </div>

          <form onSubmit={handleQuickSearch} className="masthead-search" role="search">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search headlines or topics..."
              aria-label="Search news"
            />
            <button type="submit" className="btn btn-navy btn-sm">
              <Search size={14} /> Search
            </button>
          </form>
        </div>
      </header>

      {/* Primary Navigation Bar */}
      <nav className="portal-navbar" aria-label="Primary Navigation">
        <div className="container navbar-inner">
          <button
            type="button"
            className="navbar-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <div className={`navbar-collapse ${mobileOpen ? "open" : ""}`}>
            <ul className="nav-list">
              <li className="nav-item">
                <Link href="/" className={`nav-link ${pathname === "/" ? "active" : ""}`}>
                  <Home size={15} /> Home
                </Link>
              </li>

              <li className="nav-item" ref={dropdownRef}>
                <button
                  type="button"
                  className="nav-link"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  aria-expanded={dropdownOpen}
                >
                  <LayoutGrid size={15} /> Categories <ChevronDown size={14} />
                </button>
                {dropdownOpen && (
                  <ul className="dropdown-menu">
                    <li>
                      <Link
                        href="/"
                        className="dropdown-item"
                        style={{ fontWeight: 600 }}
                        onClick={() => setDropdownOpen(false)}
                      >
                        All Categories
                      </Link>
                    </li>
                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    {categories.map((cat) => (
                      <li key={cat.categoryId}>
                        <Link
                          href={`/search?category=${cat.categoryId}`}
                          className="dropdown-item"
                          onClick={() => setDropdownOpen(false)}
                        >
                          {cat.categoryName}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>

              <li className="nav-item">
                <Link href="/#latest-news" className="nav-link">
                  <Newspaper size={15} /> Latest News
                </Link>
              </li>

              <li className="nav-item">
                <Link href="/search" className={`nav-link ${pathname === "/search" ? "active" : ""}`}>
                  <Filter size={15} /> Search &amp; Filter
                </Link>
              </li>

              <li className="nav-item">
                <Link
                  href="/notifications"
                  className={`nav-link ${pathname === "/notifications" ? "active" : ""}`}
                >
                  <Bell size={15} /> Notifications
                  {unreadCount > 0 && (
                    <span className="badge badge-pill badge-red" style={{ marginLeft: "0.25rem" }}>
                      {unreadCount}
                    </span>
                  )}
                </Link>
              </li>
            </ul>

            <ul className="nav-list">
              {!user ? (
                <>
                  <li className="nav-item">
                    <Link href="/login" className={`nav-link ${pathname === "/login" ? "active" : ""}`}>
                      <LogIn size={15} /> Login
                    </Link>
                  </li>
                  <li className="nav-item" style={{ marginLeft: "0.35rem" }}>
                    <Link href="/register" className="btn btn-sm btn-red">
                      <UserPlus size={14} /> Register
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  {user.role === "reporter" && (
                    <li className="nav-item">
                      <Link
                        href="/reporter/dashboard"
                        className={`nav-link ${pathname.startsWith("/reporter") ? "active" : ""}`}
                      >
                        <PenSquare size={15} /> Reporter Dashboard
                      </Link>
                    </li>
                  )}
                  {user.role === "admin" && (
                    <li className="nav-item">
                      <Link
                        href="/admin/dashboard"
                        className={`nav-link ${pathname.startsWith("/admin") ? "active" : ""}`}
                      >
                        <Shield size={15} /> Admin Dashboard
                      </Link>
                    </li>
                  )}
                  <li className="nav-item" style={{ marginLeft: "0.35rem" }}>
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="btn btn-sm btn-red"
                    >
                      <LogOut size={14} /> Logout ({user.username})
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
      </nav>

      {/* Breaking News Bar */}
      {latestBreaking && (
        <div className="breaking-bar">
          <div className="container breaking-bar-inner">
            <div className="breaking-content">
              <span className="breaking-label">
                <Zap size={12} /> Breaking
              </span>
              <span className="breaking-text">{latestBreaking.message}</span>
            </div>
            <Link
              href="/notifications"
              style={{
                fontSize: "0.84rem",
                fontWeight: 600,
                color: "var(--brand-navy)",
                textDecoration: "none",
                whiteSpace: "nowrap",
              }}
            >
              All Updates &rarr;
            </Link>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="portal-main">
        <div className="container">{children}</div>
      </main>

      {/* Footer */}
      <footer className="portal-footer">
        <div className="container portal-footer-inner">
          <div>
            <div className="headline-serif" style={{ color: "#ffffff", fontSize: "1.15rem" }}>
              THE DAILY CHRONICLE
            </div>
            <p style={{ margin: "0.2rem 0 0", fontSize: "0.84rem" }}>
              Online News Portal built with Next.js, Node.js (Express), and Prisma + Neon PostgreSQL.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.86rem" }}>
            <Link href="/">Home</Link>
            <Link href="/search">Search News</Link>
            <Link href="/notifications">Notifications</Link>
            {!user && (
              <>
                <Link href="/login">Login</Link>
                <Link href="/register">Register</Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
