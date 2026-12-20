import React, { useMemo, useState } from "react";
import { ArrowRight, LayoutGrid, MoreVertical, Plus, Sparkles } from "lucide-react";
import Sidebar from "../components/dashboard/Sidebar";
import Topbar from "../components/dashboard/Topbar";
import {
  formatRelativeTime,
  getDashboardAnalytics,
  getThemePreviewClass,
} from "../utils/portfolioStore";
import {
  deletePortfolioApi,
  duplicatePortfolioApi,
  togglePortfolioStatusApi,
} from "../services/portfolioApi";
import "../styles/dashboard/Dashboard.css";

function Dashboard({
  setPage,
  portfolios = [],
  onPortfoliosChange,
  onCreateNew,
  onEditPortfolio,
  onViewPortfolio,
  onCopyShareUrl,
  onNotify,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [openMenuId, setOpenMenuId] = useState(null);

  const analytics = useMemo(
    () => getDashboardAnalytics(portfolios),
    [portfolios]
  );

  const filteredPortfolios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matches = portfolios.filter((p) => {
      if (statusFilter !== "All" && p.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (p.title || "").toLowerCase().includes(q) ||
        (p.role || "").toLowerCase().includes(q) ||
        (p.status || "").toLowerCase().includes(q) ||
        (p.theme || "").toLowerCase().includes(q) ||
        (p.content?.profileName || "").toLowerCase().includes(q)
      );
    });
    return q ? matches : matches.slice(0, 6);
  }, [portfolios, searchQuery, statusFilter]);

  const isSearching = searchQuery.trim().length > 0;

  const maxWeeklyView = Math.max(
    1,
    ...analytics.weeklyViews.map((d) => d.count)
  );
  const weeklyTotal = analytics.weeklyViews.reduce(
    (sum, d) => sum + d.count,
    0
  );

  const handleToggleStatus = async (id) => {
    try {
      const target = await togglePortfolioStatusApi(id);
      const updated = portfolios.map((p) => (p.id === id ? target : p));
      onPortfoliosChange(updated);
      setOpenMenuId(null);
      if (target?.status === "Published") {
        onNotify?.(`Published "${target.title}".`, {
          label: "Copy Link",
          onClick: () => onCopyShareUrl?.(target),
        });
      } else if (target) {
        onNotify?.(`Moved "${target.title}" to Drafts.`);
      }
    } catch (error) {
      console.error("Failed to toggle status:", error);
      onNotify?.("Failed to update portfolio status.");
    }
  };

  const handleDuplicate = async (id) => {
    try {
      const copy = await duplicatePortfolioApi(id);
      onPortfoliosChange([copy, ...portfolios]);
      setOpenMenuId(null);
      onNotify?.("Portfolio duplicated.");
    } catch (error) {
      console.error("Failed to duplicate portfolio:", error);
      onNotify?.("Failed to duplicate portfolio.");
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    try {
      await deletePortfolioApi(id);
      const updated = portfolios.filter((p) => p.id !== id);
      onPortfoliosChange(updated);
      setOpenMenuId(null);
      onNotify?.(`Deleted "${title}".`);
    } catch (error) {
      console.error("Failed to delete portfolio:", error);
      onNotify?.("Failed to delete portfolio.");
    }
  };

  return (
    <div
      className="dashboard"
      onClick={() => {
        if (openMenuId !== null) setOpenMenuId(null);
      }}
    >
      <Sidebar setPage={setPage} currentPage="dashboard" />

      <div className="dashboard-main">
        <Topbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          setPage={setPage}
        />

        <main className="dashboard-content">
          {/* HEADER */}
          <div className="dashboard-header">
            <div>
              <div className="dashboard-title-row">
                <h1>Dashboard</h1>
                <span className="dashboard-live-pill">
                  {analytics.publishedCount} live · {analytics.draftCount} draft
                  {analytics.draftCount === 1 ? "" : "s"}
                </span>
              </div>
              <p>
                Real-time overview of your portfolios, drafts, and visitor
                engagement.
              </p>
            </div>

            <div className="dashboard-header-actions">
              <button
                className="secondary-header-button"
                onClick={() => setPage("templates")}
              >
                Browse Templates
              </button>
              <button
                className="create-portfolio-button"
                onClick={onCreateNew}
              >
                + Create Portfolio
              </button>
            </div>
          </div>

          {!isSearching && (
            <>
              {/* LIVE STATS */}
              <div className="stats-grid">
            {/* TOTAL PORTFOLIOS */}
            <div className="stat-card">
              <div className="stat-icon purple">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="16" rx="2.5" />
                  <path d="M3 9h18M9 9v11" />
                </svg>
              </div>
              <div className="stat-meta">
                <p>Total Portfolios</p>
                <h2>{analytics.totalPortfolios}</h2>
                <span className="stat-sub">
                  {analytics.totalPortfolios > 0
                    ? `${analytics.publishRate}% published`
                    : "No portfolios yet"}
                </span>
              </div>
            </div>

            {/* PUBLISHED */}
            <div className="stat-card">
              <div className="stat-icon blue">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
                </svg>
              </div>
              <div className="stat-meta">
                <p>Published</p>
                <h2>{analytics.publishedCount}</h2>
                <span className="stat-sub">
                  {analytics.publishedCount === 1
                    ? "1 live portfolio"
                    : `${analytics.publishedCount} live portfolios`}
                </span>
              </div>
            </div>

            {/* TOTAL VIEWS */}
            <div className="stat-card">
              <div className="stat-icon green">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </div>
              <div className="stat-meta">
                <p>Total Views</p>
                <h2>{analytics.totalViews.toLocaleString()}</h2>
                <span className="stat-sub">
                  {analytics.publishedCount > 0
                    ? `Avg ${analytics.avgViewsPerPublished} per live site`
                    : "Publish to track views"}
                </span>
              </div>
            </div>

            {/* DRAFTS */}
            <div className="stat-card">
              <div className="stat-icon orange">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9" strokeLinecap="round" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                </svg>
              </div>
              <div className="stat-meta">
                <p>Drafts</p>
                <h2>{analytics.draftCount}</h2>
                <span className="stat-sub">
                  {analytics.draftCount > 0
                    ? "In progress"
                    : "No pending drafts"}
                </span>
              </div>
            </div>
          </div>

          {/* LIVE ANALYTICS SECTION */}
          <div className="analytics-grid">
            {/* 7-DAY VIEWS CHART */}
            <section className="analytics-panel">
              <div className="panel-header">
                <div>
                  <h2>Views Activity (Last 7 Days)</h2>
                  <p>
                    {weeklyTotal} view{weeklyTotal === 1 ? "" : "s"} recorded
                    this week
                  </p>
                </div>
                <span className="panel-badge">Live Data</span>
              </div>

              <div className="views-bar-chart">
                {analytics.weeklyViews.map((day) => {
                  const heightPct =
                    day.count > 0
                      ? Math.max(14, Math.round((day.count / maxWeeklyView) * 100))
                      : 6;
                  return (
                    <div
                      className="chart-col"
                      key={day.dateKey}
                      title={`${day.label}: ${day.count} view${
                        day.count === 1 ? "" : "s"
                      }`}
                    >
                      <span className="chart-value">
                        {day.count > 0 ? day.count : ""}
                      </span>
                      <div className="chart-bar-track">
                        <div
                          className={`chart-bar-fill ${
                            day.count === 0 ? "empty" : ""
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span className="chart-label">{day.label}</span>
                    </div>
                  );
                })}
              </div>

              {analytics.totalViews === 0 && (
                <div className="analytics-hint">
                  Open any published portfolio using <strong>View Live</strong>{" "}
                  to record real visitor views here.
                </div>
              )}
            </section>

            {/* STATUS & RECENT ACTIVITY */}
            <section className="analytics-panel">
              <div className="panel-header">
                <div>
                  <h2>Portfolio Insights</h2>
                  <p>Publish ratio & recent activity</p>
                </div>
              </div>

              {/* Publish ratio bar */}
              <div className="ratio-block">
                <div className="ratio-labels">
                  <span>Publish Rate</span>
                  <strong>{analytics.publishRate}%</strong>
                </div>
                <div className="ratio-track">
                  <div
                    className="ratio-fill"
                    style={{ width: `${analytics.publishRate}%` }}
                  />
                </div>
                <div className="ratio-legend">
                  <span>
                    <i className="dot published" /> {analytics.publishedCount}{" "}
                    Published
                  </span>
                  <span>
                    <i className="dot draft" /> {analytics.draftCount} Drafts
                  </span>
                </div>
              </div>

              {/* Top performer */}
              <div className="top-performer-box">
                <span className="top-performer-label">Top Performing</span>
                {analytics.topPortfolio && analytics.topPortfolio.views > 0 ? (
                  <div className="top-performer-row">
                    <div>
                      <strong>{analytics.topPortfolio.title}</strong>
                      <small>{analytics.topPortfolio.role}</small>
                    </div>
                    <span className="top-views-badge">
                      {analytics.topPortfolio.views} views
                    </span>
                  </div>
                ) : (
                  <p className="top-performer-empty">
                    No portfolio views recorded yet.
                  </p>
                )}
              </div>

              {/* Activity feed */}
              <div className="activity-feed">
                <span className="top-performer-label">Recent Activity</span>
                {analytics.recentActivity.length === 0 ? (
                  <p className="top-performer-empty">
                    Create or edit a portfolio to see activity.
                  </p>
                ) : (
                  <ul>
                    {analytics.recentActivity.slice(0, 3).map((act) => (
                      <li key={act.id}>
                        <span className={`activity-dot ${act.type}`} />
                        <span className="activity-text">{act.text}</span>
                        <span className="activity-time">
                          {formatRelativeTime(act.time)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
            </>
          )}

          {/* RECENT PORTFOLIOS */}
          <section className="portfolio-section-dashboard">
            <div className="section-heading">
              <div>
                <h2>
                  {isSearching
                    ? `Search Results (${filteredPortfolios.length})`
                    : "Recent Portfolios"}
                </h2>
                <p>
                  {isSearching
                    ? `Matching portfolios for "${searchQuery.trim()}"`
                    : "Your recently created, drafted, and published portfolios."}
                </p>
              </div>

              <div className="section-controls">
                <div className="filter-pills">
                  {["All", "Published", "Draft"].map((tab) => (
                    <button
                      key={tab}
                      className={`filter-pill ${
                        statusFilter === tab ? "active" : ""
                      }`}
                      onClick={() => setStatusFilter(tab)}
                    >
                      {tab === "Draft" ? "Drafts" : tab}
                    </button>
                  ))}
                </div>

                <button
                  className="view-all-button"
                  style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                  onClick={() => setPage("portfolios")}
                >
                  View All <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>

            {portfolios.length === 0 ? (
              <div className="dashboard-empty-state">
                <div className="empty-state-icon">
                  <Sparkles size={22} aria-hidden="true" />
                </div>
                <h3>No portfolios created yet</h3>
                <p>
                  Start from scratch or pick a template to see live counts,
                  drafts, and view analytics populate automatically.
                </p>
                <div className="empty-state-actions">
                  <button
                    className="create-portfolio-button"
                    onClick={onCreateNew}
                  >
                    + Create Your First Portfolio
                  </button>
                  <button
                    className="secondary-header-button"
                    onClick={() => setPage("templates")}
                  >
                    Explore Templates
                  </button>
                </div>
              </div>
            ) : filteredPortfolios.length === 0 ? (
              <div className="dashboard-empty-state compact">
                <h3>No matching portfolios</h3>
                <p>Try clearing your search or switching the status filter.</p>
              </div>
            ) : (
              <div className="portfolio-grid">
                {filteredPortfolios.map((portfolio) => (
                  <div className="portfolio-card" key={portfolio.id}>
                    <div
                      className={`portfolio-card-preview ${getThemePreviewClass(
                        portfolio.theme
                      )}`}
                    >
                      <div className="preview-content">
                        <div className="preview-avatar">
                          {portfolio.initial}
                        </div>
                        <div>
                          <strong>{portfolio.title}</strong>
                          <span>{portfolio.role}</span>
                        </div>
                      </div>
                    </div>

                    <div className="portfolio-card-body">
                      <div>
                        <h3>{portfolio.title}</h3>
                        <p>
                          Edited {formatRelativeTime(portfolio.updatedAt)} ·{" "}
                          {portfolio.views || 0} view
                          {portfolio.views === 1 ? "" : "s"}
                        </p>
                      </div>

                      <span
                        className={`status ${(
                          portfolio.status || "Draft"
                        ).toLowerCase()}`}
                      >
                        {portfolio.status || "Draft"}
                      </span>
                    </div>

                    <div className="portfolio-card-actions">
                      <div className="card-primary-actions">
                        <button
                          className="edit-button"
                          onClick={() => onEditPortfolio(portfolio)}
                        >
                          Edit
                        </button>

                        {portfolio.status === "Published" && (
                          <button
                            className="view-live-button"
                            onClick={() => onViewPortfolio(portfolio)}
                          >
                            View Live
                          </button>
                        )}
                      </div>

                      <div className="card-menu-wrapper">
                        <button
                          className="more-button"
                          aria-label="More portfolio actions"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(
                              openMenuId === portfolio.id ? null : portfolio.id
                            );
                          }}
                        >
                          <MoreVertical size={16} aria-hidden="true" />
                        </button>

                        {openMenuId === portfolio.id && (
                          <div
                            className="card-dropdown-menu"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {portfolio.status === "Published" && (
                              <button
                                onClick={() => {
                                  onCopyShareUrl?.(portfolio.id);
                                  setOpenMenuId(null);
                                }}
                              >
                                Copy Share Link
                              </button>
                            )}
                            <button
                              onClick={() => handleToggleStatus(portfolio.id)}
                            >
                              {portfolio.status === "Published"
                                ? "Move to Draft"
                                : "Publish Portfolio"}
                            </button>
                            <button
                              onClick={() => handleDuplicate(portfolio.id)}
                            >
                              Duplicate
                            </button>
                            <button
                              className="danger"
                              onClick={() =>
                                handleDelete(portfolio.id, portfolio.title)
                              }
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* QUICK ACTIONS */}
          <section className="quick-actions-section">
            <div className="section-heading">
              <div>
                <h2>Quick Actions</h2>
                <p>Jump straight into building or managing your work.</p>
              </div>
            </div>

            <div className="quick-actions-grid">
              <button className="quick-action-card" onClick={onCreateNew}>
                <div className="quick-action-icon">
                  <Plus size={18} aria-hidden="true" />
                </div>
                <div>
                  <h3>Create Portfolio</h3>
                  <p>Start a new portfolio from scratch.</p>
                </div>
                <span><ArrowRight size={16} aria-hidden="true" /></span>
              </button>

              <button
                className="quick-action-card"
                onClick={() => setPage("templates")}
              >
                <div className="quick-action-icon">
                  <Sparkles size={18} aria-hidden="true" />
                </div>
                <div>
                  <h3>Choose Template</h3>
                  <p>Pick a ready-made portfolio layout.</p>
                </div>
                <span><ArrowRight size={16} aria-hidden="true" /></span>
              </button>

              <button
                className="quick-action-card"
                onClick={() => setPage("portfolios")}
              >
                <div className="quick-action-icon">
                  <LayoutGrid size={18} aria-hidden="true" />
                </div>
                <div>
                  <h3>Manage Portfolios</h3>
                  <p>Filter, duplicate, publish, or delete sites.</p>
                </div>
                <span><ArrowRight size={16} aria-hidden="true" /></span>
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
