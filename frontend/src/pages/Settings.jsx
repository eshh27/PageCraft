import React, { useEffect, useState } from "react";
import Sidebar from "../components/dashboard/Sidebar";
import Topbar from "../components/dashboard/Topbar";
import { DEFAULT_SETTINGS } from "../utils/portfolioStore";
import {
  deleteAllPortfoliosApi,
  fetchPortfolios,
  fetchSettingsApi,
  saveSettingsApi,
} from "../services/portfolioApi";
import "../styles/dashboard/Settings.css";

function Settings({ setPage, onPortfoliosChange }) {
  const [form, setForm] = useState({ ...DEFAULT_SETTINGS });
  const [savedNotice, setSavedNotice] = useState("");
  const [portfolios, setPortfolios] = useState([]);
  const [portfolioCount, setPortfolioCount] = useState(0);

  useEffect(() => {
    fetchSettingsApi()
      .then((data) => {
        setForm({ ...DEFAULT_SETTINGS, ...data });
      })
      .catch((error) => {
        console.error("Failed to load settings from MongoDB:", error);
      });

    fetchPortfolios()
      .then((list) => {
        setPortfolios(list);
        setPortfolioCount(list.length);
      })
      .catch((error) => {
        console.error("Failed to load portfolios count:", error);
      });
  }, []);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (savedNotice) setSavedNotice("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const saved = await saveSettingsApi(form);
      setForm({ ...DEFAULT_SETTINGS, ...saved });
      setSavedNotice("Settings saved to MongoDB.");
    } catch (error) {
      console.error("Failed to save settings:", error);
      setSavedNotice("Failed to save settings.");
    }
  };

  const handleResetDefaults = async () => {
    try {
      const reset = await saveSettingsApi({ ...DEFAULT_SETTINGS });
      setForm({ ...DEFAULT_SETTINGS, ...reset });
      setSavedNotice("Reset to default preferences.");
    } catch (error) {
      console.error("Failed to reset settings:", error);
      setSavedNotice("Failed to reset settings.");
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(portfolios, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "pagecraft-portfolios.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleClearPortfolios = async () => {
    if (portfolioCount === 0) return;
    if (
      !window.confirm(
        `Delete all ${portfolioCount} saved portfolio(s) from MongoDB? This cannot be undone.`
      )
    ) {
      return;
    }
    try {
      await deleteAllPortfoliosApi();
      setPortfolios([]);
      setPortfolioCount(0);
      onPortfoliosChange?.([]);
      setSavedNotice("All portfolios cleared.");
    } catch (error) {
      console.error("Failed to clear portfolios:", error);
      setSavedNotice("Failed to clear portfolios.");
    }
  };

  return (
    <div className="dashboard">
      <Sidebar setPage={setPage} currentPage="settings" />

      <div className="dashboard-main">
        <Topbar setPage={setPage} />

        <main className="settings-page">
          <div className="settings-header">
            <div>
              <h1>Settings</h1>
              <p>
                Manage your profile details, default editor preferences, and
                local data.
              </p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            {/* Profile Info */}
            <section className="settings-card">
              <div className="settings-card-header">
                <h2>Profile Defaults</h2>
                <p>
                  Used to pre-fill your name, title, and contact info when
                  creating a blank portfolio.
                </p>
              </div>

              <div className="settings-form">
                <div className="form-group">
                  <label htmlFor="settings-name">Full Name</label>
                  <input
                    id="settings-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Alex Rivera"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="settings-email">Email</label>
                  <input
                    id="settings-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="e.g. alex@example.com"
                  />
                </div>

                <div className="form-group form-group-full">
                  <label htmlFor="settings-role">Default Headline / Role</label>
                  <input
                    id="settings-role"
                    type="text"
                    value={form.role}
                    onChange={(e) => updateField("role", e.target.value)}
                    placeholder="e.g. CS Student · Full-Stack Developer"
                  />
                </div>

                <div className="form-group form-group-full">
                  <label htmlFor="settings-bio">Default About Bio</label>
                  <textarea
                    id="settings-bio"
                    rows={3}
                    value={form.bio}
                    onChange={(e) => updateField("bio", e.target.value)}
                    placeholder="Short intro used when starting a new blank portfolio..."
                  />
                </div>
              </div>
            </section>

            {/* Editor Defaults */}
            <section className="settings-card">
              <div className="settings-card-header">
                <h2>Editor Defaults</h2>
                <p>
                  Choose the starting style applied whenever you click Create
                  Blank Portfolio.
                </p>
              </div>

              <div className="settings-form">
                <div className="form-group">
                  <label htmlFor="settings-theme">Default Theme</label>
                  <select
                    id="settings-theme"
                    value={form.defaultTheme}
                    onChange={(e) =>
                      updateField("defaultTheme", e.target.value)
                    }
                  >
                    <option value="indigo">Indigo</option>
                    <option value="emerald">Emerald</option>
                    <option value="sunset">Sunset</option>
                    <option value="rose">Rose</option>
                    <option value="warm-beige">Warm Beige</option>
                    <option value="midnight">Midnight (Dark)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="settings-font">Default Font</label>
                  <select
                    id="settings-font"
                    value={form.defaultFont}
                    onChange={(e) => updateField("defaultFont", e.target.value)}
                  >
                    <option value="inter">Inter (Sans)</option>
                    <option value="poppins">Poppins</option>
                    <option value="serif">Georgia (Serif)</option>
                    <option value="mono">Monospace</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="settings-layout">Default Layout</label>
                  <select
                    id="settings-layout"
                    value={form.defaultLayout}
                    onChange={(e) =>
                      updateField("defaultLayout", e.target.value)
                    }
                  >
                    <option value="standard">Standard</option>
                    <option value="centered">Centered</option>
                    <option value="compact">Compact</option>
                    <option value="wide">Wide</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Local Data & Backup */}
            <section className="settings-card">
              <div className="settings-card-header">
                <h2>Local Data & Backup</h2>
                <p>
                  Your portfolios are stored in this browser (
                  {portfolioCount} saved). Export a backup or clear local
                  storage.
                </p>
              </div>

              <div className="settings-data-actions">
                <button
                  type="button"
                  className="secondary-settings-button"
                  onClick={handleExportJson}
                  disabled={portfolioCount === 0}
                >
                  Export Portfolios (.json)
                </button>

                <button
                  type="button"
                  className="danger-settings-button"
                  onClick={handleClearPortfolios}
                  disabled={portfolioCount === 0}
                >
                  Clear All Portfolios
                </button>
              </div>
            </section>

            {/* Save Bar */}
            <div className="settings-save">
              <div className="settings-save-status">
                {savedNotice && (
                  <span className="settings-saved-pill">{savedNotice}</span>
                )}
              </div>

              <div className="settings-save-buttons">
                <button
                  type="button"
                  className="secondary-settings-button"
                  onClick={handleResetDefaults}
                >
                  Reset Defaults
                </button>
                <button type="submit" className="save-settings-button">
                  Save Changes
                </button>
              </div>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}

export default Settings;
