import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Globe, LayoutTemplate, Redo2, Undo2 } from "lucide-react";
import {
  fetchPortfolios,
  fetchPortfolioById,
  createPortfolio,
  updatePortfolio,
  publishPortfolioApi,
  fetchSettingsApi,
} from "./services/portfolioApi";
import "./App.css";

import LeftSidebar from "./components/LeftSidebar";
import PortfolioCanvas from "./components/PortfolioCanvas";
import RightSidebar, {THEME_PRESETS} from "./components/RightSidebar";
import BrandLogo from "./components/BrandLogo";

import PublishPage from "./pages/PublishPage";
import PublicPortfolio from "./pages/PublicPortfolio";
import MyPortfolios from "./pages/MyPortfolios";
import PublishedPortfolios from "./pages/PublishedPortfolios";
import Templates from "./pages/Templates";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";

import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { DEFAULT_SETTINGS } from "./utils/portfolioStore";

const DEFAULT_SOCIALS = {
  github: "",
  linkedin: "",
  website: "",
  email: "",
  phone: "",
};

const EMPTY_CONTENT = {
  profileName: "",
  profileTitle: "",
  profileImage: "",
  aboutHeading: "About Me",
  aboutText: "",
  contactEmail: "",
  contactPhone: "",
  contactGithub: "",
  contactLinkedin: "",
  skills: [],
  projects: [],
  experiences: [],
  education: [],
};

function App() {
  const [theme, setTheme] = useState("alabaster");
  const [font, setFont] = useState("inter");
  const [accentColor, setAccentColor] = useState("#18181b");
  const [layout, setLayout] = useState("standard");
  const [spacing, setSpacing] = useState("normal");
  const [background, setBackground] = useState("#ffffff");

  const [socialLinks, setSocialLinks] = useState({
    github: "",
    linkedin: "",
    website: "",
    email: "",
    phone: "",
  });

  const [portfolioName, setPortfolioName] = useState("My Dev Portfolio");
  const [portfolios, setPortfolios] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [content, setContent] = useState(EMPTY_CONTENT);
  const contentRef = useRef(EMPTY_CONTENT);
  const [activePortfolioId, setActivePortfolioId] = useState(() =>
    new URLSearchParams(window.location.search).get("portfolioId")
  );
  const hasEditedRef = useRef(false);
  const isSavingRef = useRef(false);

  const [previewMode, setPreviewMode] = useState(false);
  const [published, setPublished] = useState(false);
  const [publishedSlug, setPublishedSlug] = useState("my-dev-portfolio");

  const [saveStatus, setSaveStatus] = useState("Unsaved");
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [canvasVersion, setCanvasVersion] = useState(0);

  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isRestoringRef = useRef(false);

  const markUnsaved = useCallback(() => {
    hasEditedRef.current = true;
    setSaveStatus("Unsaved");
  }, []);

  const handleContentChange = useCallback((nextContent) => {
    contentRef.current = nextContent;
    setContent(nextContent);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("token")) return;

    const syncPortfolios = () => {
      fetchPortfolios()
        .then((data) => {
          setPortfolios(data);
        })
        .catch((error) => {
          console.error("Failed to load MongoDB portfolios:", error);
        });
    };

    syncPortfolios();

    const handlePageShow = () => {
      syncPortfolios();
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "hidden") return;
      syncPortfolios();
    };

    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, []);

  // Check if user clicked EDIT from My Portfolios or Dashboard
  const editMode =
    new URLSearchParams(window.location.search).get("edit") === "true";

  // --------------------------------
  // LOAD DATA
  // --------------------------------
  useEffect(() => {
    const loadData = async () => {
      try {
        if (editMode) {
          const portfolioId = new URLSearchParams(window.location.search).get("portfolioId");

          const data = portfolioId ? await fetchPortfolioById(portfolioId) : null;

          if (data) {
            setActivePortfolioId(data.id || portfolioId);
            const loadedBlocks = data.blocks || [];
            const loadedTheme = data.theme || "alabaster";
            const loadedFont = data.font || "inter";
            const loadedAccent = data.accentColor || "#18181b";
            const loadedLayout = data.layout || "standard";
            const loadedSpacing = data.spacing || "normal";
            const loadedBg = data.background || "#ffffff";
            const loadedName = data.portfolioName || data.title || data.name || "My Dev Portfolio";
            const loadedSocials = data.socialLinks || { ...DEFAULT_SOCIALS };
            const loadedContent = {
              profileName: data.profileName || "",
              profileTitle: data.profileTitle || "",
              profileImage: data.profileImage || "",
              aboutHeading: data.aboutHeading || "About Me",
              aboutText: data.aboutText || "",
              contactEmail: data.contactEmail || "",
              contactPhone: data.contactPhone || "",
              contactGithub: data.contactGithub ?? loadedSocials.github ?? "",
              contactLinkedin: data.contactLinkedin ?? loadedSocials.linkedin ?? "",
              skills: Array.isArray(data.skills) ? data.skills : [],
              projects: Array.isArray(data.projects) ? data.projects : [],
              experiences: Array.isArray(data.experiences) ? data.experiences : [],
              education: Array.isArray(data.education) ? data.education : [],
            };

            isRestoringRef.current = true;
            hasEditedRef.current = false;
            contentRef.current = loadedContent;
            setContent(loadedContent);
            setPortfolioName(loadedName);
            setBlocks(loadedBlocks);
            setTheme(loadedTheme);
            setFont(loadedFont);
            setAccentColor(loadedAccent);
            setLayout(loadedLayout);
            setSpacing(loadedSpacing);
            setBackground(loadedBg);
            setSocialLinks(loadedSocials);
            if (data.slug) setPublishedSlug(data.slug);
            setSaveStatus("Saved");

            setHistory([
              {
                portfolioName: loadedName,
                blocks: loadedBlocks,
                theme: loadedTheme,
                font: loadedFont,
                accentColor: loadedAccent,
                layout: loadedLayout,
                spacing: loadedSpacing,
                background: loadedBg,
                socialLinks: loadedSocials,
              },
            ]);
            setHistoryIndex(0);
            setCanvasVersion((v) => v + 1);
          }
        } else {
          const emptySocials = { ...DEFAULT_SOCIALS };

          let settings = { ...DEFAULT_SETTINGS };
          if (localStorage.getItem("token")) {
            try {
              const remoteSettings = await fetchSettingsApi();
              settings = { ...DEFAULT_SETTINGS, ...remoteSettings };
            } catch {
              /* fallback to default settings */
            }
          }

          const newPortfolioName = "My Dev Portfolio";
          const newTheme = settings.defaultTheme || "alabaster";
          const newFont = settings.defaultFont || "inter";
          const newLayout = settings.defaultLayout || "standard";

          const selectedTheme =
            THEME_PRESETS.find((preset) => preset.id === newTheme) ||
            THEME_PRESETS[0];

          const initialContent = {
            ...EMPTY_CONTENT,
            profileName: settings.name || "",
            profileTitle: settings.role || "",
            aboutText: settings.bio || "",
            contactEmail: settings.email || "",
          };

          isRestoringRef.current = true;
          hasEditedRef.current = false;
          contentRef.current = initialContent;
          setContent(initialContent);
          setActivePortfolioId(null);

          setPortfolioName(newPortfolioName);
          setBlocks([]);
          setTheme(newTheme);
          setFont(newFont);
          setAccentColor(selectedTheme.accent);
          setLayout(newLayout);
          setSpacing("normal");
          setBackground(selectedTheme.bg);
          setSocialLinks(emptySocials);

          setHistory([
            {
              portfolioName: newPortfolioName,
              blocks: [],
              theme: newTheme,
              font: newFont,
              accentColor: selectedTheme.accent,
              layout: newLayout,
              spacing: "normal",
              background: selectedTheme.bg,
              socialLinks: emptySocials,
            },
          ]);

          setHistoryIndex(0);
          setCanvasVersion((v) => v + 1);
        }
      } catch (error) {
        console.error("Failed to load portfolio:", error);
      } finally {
        setIsLoaded(true);
      }
    };

    loadData();
  }, [editMode]);
  // --------------------------------
  // HISTORY (UNDO / REDO)
  // --------------------------------
  useEffect(() => {
    if (!isLoaded) return;
    if (isRestoringRef.current) {
      isRestoringRef.current = false;
      return;
    }

    const snapshot = {
      portfolioName,
      blocks,
      theme,
      font,
      accentColor,
      layout,
      spacing,
      background,
      socialLinks,
    };

    setHistory((prev) => {
      const current = prev[historyIndex];
      if (current && JSON.stringify(current) === JSON.stringify(snapshot)) {
        return prev;
      }
      const next = prev.slice(0, historyIndex + 1);
      next.push(snapshot);
      if (next.length > 40) {
        next.shift();
      }
      setHistoryIndex(next.length - 1);
      return next;
    });
  }, [
    isLoaded,
    portfolioName,
    blocks,
    theme,
    font,
    accentColor,
    layout,
    spacing,
    background,
    socialLinks,
    historyIndex,
  ]);

  const applySnapshot = (snapshot) => {
    isRestoringRef.current = true;
    setPortfolioName(snapshot.portfolioName);
    setBlocks(snapshot.blocks);
    setTheme(snapshot.theme);
    setFont(snapshot.font);
    setAccentColor(snapshot.accentColor);
    setLayout(snapshot.layout);
    setSpacing(snapshot.spacing);
    setBackground(snapshot.background);
    setSocialLinks(snapshot.socialLinks);
    markUnsaved();
  };

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const prevIdx = historyIndex - 1;
    setHistoryIndex(prevIdx);
    applySnapshot(history[prevIdx]);
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    applySnapshot(history[nextIdx]);
  };

  // --------------------------------
  // LOAD STARTER PORTFOLIO
  // --------------------------------
  const loadStarterTemplate = () => {
    const base = Date.now();
    const starterBlocks = [
      { id: base + 1, type: "Header" },
      { id: base + 2, type: "About" },
      { id: base + 3, type: "Skills" },
      { id: base + 4, type: "Projects" },
      { id: base + 5, type: "Experience" },
      { id: base + 6, type: "Education" },
      { id: base + 7, type: "Contact" },
    ];

    const starterContent = {
      profileName: "Alex Rivera",
      profileTitle: "Full-Stack Product Engineer",
      profileImage: "",
      aboutHeading: "About Me",
      aboutText:
        "I design and build fast, accessible web applications with clean architecture and thoughtful UX. Over the past 4 years I've shipped developer tools, design systems, and SaaS dashboards from 0 to 1.",
      contactEmail: "alex.rivera@example.com",
      contactPhone: "+1 (415) 890-4312",
      contactGithub: "github.com/alexrivera",
      contactLinkedin: "linkedin.com/in/alexrivera",
      skills: [
        "React",
        "TypeScript",
        "Node.js",
        "Next.js",
        "PostgreSQL",
        "Tailwind CSS",
        "Figma",
      ],
      projects: [
        {
          id: base + 101,
          title: "Pulse Analytics",
          description:
            "Real-time product metrics dashboard with a custom query builder and automated anomaly alerts for SaaS teams.",
          tags: ["React", "TypeScript", "PostgreSQL"],
          link: "https://github.com/alexrivera/pulse-analytics",
        },
        {
          id: base + 102,
          title: "Dockyard CLI",
          description:
            "Zero-config local container orchestrator and log viewer built to speed up microservice onboarding.",
          tags: ["Node.js", "Docker", "CLI"],
          link: "https://github.com/alexrivera/dockyard",
        },
      ],
      experiences: [
        {
          id: base + 201,
          title: "Senior Frontend Engineer",
          details: "Linearity Labs · 2023 — Present",
          summary:
            "Led the design system migration and reduced dashboard bundle size by 38% across core customer workflows.",
        },
        {
          id: base + 202,
          title: "Software Engineer",
          details: "Northstar Cloud · 2021 — 2023",
          summary:
            "Built billing, usage metering, and collaborative workspace APIs serving 12,000+ monthly active teams.",
        },
      ],
      education: [
        {
          id: base + 301,
          degree: "B.S. in Computer Science",
          details: "University of Washington · 2017 — 2021",
          summary: "Focus in Human-Computer Interaction and Distributed Systems.",
        },
      ],
    };

    contentRef.current = starterContent;
    setContent(starterContent);

    setSocialLinks({
      github: "https://github.com/alexrivera",
      linkedin: "https://linkedin.com/in/alexrivera",
      website: "https://alexrivera.dev",
      email: "alex.rivera@example.com",
      phone: "",
    });
    if (portfolioName === "My Dev Portfolio") {
      setPortfolioName("Alex Rivera Portfolio");
    }
    setBlocks(starterBlocks);
    setCanvasVersion((v) => v + 1);
    markUnsaved();
  };

  const handleUseTemplate = (template) => {
    const config = template.config;
    const templateContent = config.content;
    const base = Date.now();

    const newBlocks = config.blocks.map((type, index) => ({
      id: base + index + 1,
      type,
    }));

    // Apply editor settings
    setTheme(config.theme);
    setFont(config.font);
    setAccentColor(config.accentColor);
    setLayout(config.layout);
    setSpacing(config.spacing);
    setBackground(config.background);
    setSocialLinks(config.socialLinks);

    // Apply portfolio content
    setPortfolioName(`${templateContent.profileName} Portfolio`);
    setBlocks(newBlocks);

    const nextContent = {
      profileName: templateContent.profileName || "",
      profileTitle: templateContent.profileTitle || "",
      profileImage: "",
      aboutHeading: templateContent.aboutHeading || "About Me",
      aboutText: templateContent.aboutText || "",
      skills: templateContent.skills || [],
      projects: templateContent.projects || [],
      experiences: templateContent.experiences || [],
      education: templateContent.education || [],
      contactEmail: templateContent.contactEmail || "",
      contactPhone: templateContent.contactPhone || "",
      contactGithub: config.socialLinks.github || "",
      contactLinkedin: config.socialLinks.linkedin || "",
    };

    contentRef.current = nextContent;
    setContent(nextContent);
    setActivePortfolioId(null);

    setCanvasVersion((v) => v + 1);
    markUnsaved();

    // Return to editor
    window.history.pushState({}, "", "/editor");
  };

 
  // --------------------------------
  // ADD BLOCK
  // --------------------------------

  const addBlock = (blockType) => {
    const newBlock = {
      id: Date.now(),
      type: blockType,
    };

    setBlocks((prev) => [...prev, newBlock]);
    markUnsaved();
  };

  // --------------------------------
  // DELETE BLOCK
  // --------------------------------

  const deleteBlock = (id) => {
    setBlocks((prev) =>
      prev.filter((block) => block.id !== id)
    );

    if (selectedBlockId === id) {
      setSelectedBlockId(null);
    }
    markUnsaved();
  };

  // --------------------------------
  // MOVE BLOCK
  // --------------------------------

  const moveBlock = (fromIndex, toIndex) => {
    setBlocks((prev) => {
      const updated = [...prev];

      if (
        fromIndex < 0 ||
        fromIndex >= updated.length ||
        toIndex < 0 ||
        toIndex >= updated.length
      ) {
        return prev;
      }

      const [movedBlock] = updated.splice(fromIndex, 1);

      updated.splice(toIndex, 0, movedBlock);

      return updated;
    });
    markUnsaved();
  };

  // --------------------------------
  // GET PORTFOLIO DATA
  // --------------------------------

  const getPortfolioData = useCallback(() => {
    const c = contentRef.current || EMPTY_CONTENT;
    return {
      portfolioName,
      blocks,
      theme,
      font,
      accentColor,
      layout,
      spacing,
      background,
      socialLinks,
      profileName: c.profileName || "",
      profileTitle: c.profileTitle || "",
      profileImage: c.profileImage || "",
      aboutHeading: c.aboutHeading || "About Me",
      aboutText: c.aboutText || "",
      contactEmail: c.contactEmail || "",
      contactPhone: c.contactPhone || "",
      contactGithub: c.contactGithub || "",
      contactLinkedin: c.contactLinkedin || "",
      skills: Array.isArray(c.skills) ? c.skills : [],
      projects: Array.isArray(c.projects) ? c.projects : [],
      experiences: Array.isArray(c.experiences) ? c.experiences : [],
      education: Array.isArray(c.education) ? c.education : [],
    };
  }, [
    portfolioName,
    blocks,
    theme,
    font,
    accentColor,
    layout,
    spacing,
    background,
    socialLinks,
  ]);

  // --------------------------------
  // AUTO-SAVE DRAFT TO MONGODB
  // --------------------------------

  const saveDraftToMongo = useCallback(async () => {
    if (!localStorage.getItem("token") || isSavingRef.current) return null;
    isSavingRef.current = true;
    try {
      setSaveStatus("Saving...");
      const portfolioData = getPortfolioData();
      const displayName =
        portfolioName.trim() ||
        (portfolioData.profileName || "").trim() ||
        "Untitled Portfolio";

      const payload = {
        ...portfolioData,
        title: displayName,
        name: displayName,
      };

      const targetId =
        activePortfolioId ||
        new URLSearchParams(window.location.search).get("portfolioId");

      let saved;
      if (targetId) {
        saved = await updatePortfolio(targetId, payload);
      } else {
        saved = await createPortfolio(payload);
        if (saved?.id) {
          setActivePortfolioId(saved.id);
          window.history.replaceState(
            {},
            "",
            `/editor?edit=true&portfolioId=${encodeURIComponent(saved.id)}`
          );
        }
      }

      hasEditedRef.current = false;
      setSaveStatus("Saved");
      fetchPortfolios()
        .then((list) => setPortfolios(list))
        .catch(() => {});
      return saved;
    } catch (error) {
      console.error("Failed to save draft to MongoDB:", error);
      setSaveStatus("Unsaved");
      return null;
    } finally {
      isSavingRef.current = false;
    }
  }, [activePortfolioId, getPortfolioData, portfolioName]);

  useEffect(() => {
    if (
      !isLoaded ||
      !hasEditedRef.current ||
      saveStatus !== "Unsaved" ||
      window.location.pathname !== "/editor" ||
      !localStorage.getItem("token")
    ) {
      return;
    }

    const timer = setTimeout(() => {
      saveDraftToMongo();
    }, 1000);

    return () => clearTimeout(timer);
  }, [isLoaded, saveStatus, content, portfolioName, blocks, theme, font, accentColor, layout, spacing, background, socialLinks, saveDraftToMongo]);

  // --------------------------------
  // PUBLISH
  // --------------------------------

  const publishPortfolio = async () => {
    try {
      setSaveStatus("Saving...");

      const portfolioData = getPortfolioData();

      const portfolioElement = document.querySelector(
        ".canvas-area .portfolio-page"
      );

      let previewImage = "";

      if (portfolioElement) {
        const canvas = await html2canvas(portfolioElement, {
          scale: 1,
          useCORS: true,
          backgroundColor: background.startsWith("#") ? background : "#f8fafc",
          ignoreElements: (element) =>
            element.classList.contains("delete-block-button") ||
            element.classList.contains("add-block-button"),
        });

        previewImage = canvas.toDataURL("image/png");
      }

      const displayName =
        portfolioName.trim() ||
        (portfolioData.profileName || "").trim() ||
        "Untitled Portfolio";

      const editId =
        activePortfolioId ||
        new URLSearchParams(window.location.search).get("portfolioId");

      let portfolioId = editId;

      const portfolioPayload = {
        ...portfolioData,
        title: displayName,
        name: displayName,
        preview: previewImage,
      };

      if (editId) {
        await updatePortfolio(editId, portfolioPayload);
      } else {
        const result = await createPortfolio(portfolioPayload);
        portfolioId = result.id || result.portfolioId;
        if (portfolioId) {
          setActivePortfolioId(portfolioId);
          window.history.replaceState(
            {},
            "",
            `/editor?edit=true&portfolioId=${encodeURIComponent(portfolioId)}`
          );
        }
      }

      if (!portfolioId) {
        throw new Error("Portfolio ID was not received from MongoDB");
      }

      const publishedDoc = await publishPortfolioApi(portfolioId);
      const updatedPortfolios = await fetchPortfolios();
      setPortfolios(updatedPortfolios);

      hasEditedRef.current = false;
      setPublishedSlug(publishedDoc?.slug || portfolioId);
      setPublished(true);
      setSaveStatus("Saved");
    } catch (error) {
      console.error("Failed to publish portfolio:", error);
      setSaveStatus("Unsaved");
    }
  };

  // --------------------------------
  // EXPORT PDF
  // --------------------------------

  const exportToPDF = async () => {
    const portfolioElement = document.querySelector(
      ".preview-screen .portfolio-page"
    );

    if (!portfolioElement || isExportingPDF) {
      return;
    }

    try {
      setIsExportingPDF(true);
      setSaveStatus("Saving...");

      const canvas = await html2canvas(
        portfolioElement,
        {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          backgroundColor: background.startsWith("#") ? background : "#ffffff",

          ignoreElements: (element) =>
            element.classList.contains(
              "delete-block-button"
            ) ||
            element.classList.contains(
              "add-block-button"
            ),
        }
      );

      const imgData =
        canvas.toDataURL("image/png");

      const pdf = new jsPDF(
        "p",
        "mm",
        "a4"
      );

      const pageWidth = 210;
      const pageHeight = 297;

      const imgWidth = pageWidth;

      const imgHeight =
        (canvas.height * imgWidth) /
        canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(
        imgData,
        "PNG",
        0,
        position,
        imgWidth,
        imgHeight
      );

      heightLeft -= pageHeight;

      while (heightLeft > 1) {
        position = heightLeft - imgHeight;

        pdf.addPage();

        pdf.addImage(
          imgData,
          "PNG",
          0,
          position,
          imgWidth,
          imgHeight
        );

        heightLeft -= pageHeight;
      }

      const safeFileName = (portfolioName || "Pagecraft-Portfolio")
        .trim()
        .replace(/[\\/:*?"<>|]+/g, "-") || "Pagecraft-Portfolio";

      pdf.save(`${safeFileName}.pdf`);
      setSaveStatus("Saved");
    } catch (error) {
      console.error(
        "Failed to export PDF:",
        error
      );
      setSaveStatus("Unsaved");
      window.alert("Could not export PDF. Check the browser console for details.");
    } finally {
      setIsExportingPDF(false);
    }
  };

  // --------------------------------
  // PAGE ROUTES
  // --------------------------------
 const setPage = (page) => {
  const routes = {
    dashboard: "/dashboard",
    templates: "/templates",
    portfolios: "/my-portfolios",
    settings: "/settings",
    published: "/published-portfolios",
    editor: "/editor",
  };

  window.location.href = routes[page] || "/dashboard";
};

  const path = window.location.pathname;
  if (path === "/login") {
    return <Login />;
  }

  if (path === "/register") {
   return <Register />;
}

if (path === "/") {
  return <Landing />;
}

if (!localStorage.getItem("token") &&
    path !== "/login" &&
    path !== "/register" &&
    path !=="/" &&
  !path.startsWith("/p/")) {
  window.location.href = "/login";
  return null;
}

  if (!isLoaded) {
    return null;
  }

 if (path !== "/editor" &&
    path !== "/dashboard" &&
    path !== "/my-portfolios" &&
    path !== "/templates" &&
    path !== "/settings" &&
    path !== "/published-portfolios" &&
    !path.startsWith("/p/")) {
  window.location.href = "/editor";
  return null;
}

if (path === "/dashboard") {
  return (
    <Dashboard
      setPage={setPage}
      portfolios={portfolios}
      onPortfoliosChange={(updated) => setPortfolios(updated)}
      onCreateNew={() => setPage("editor")}
      onEditPortfolio={(portfolio) => {
        window.location.href = `/editor?edit=true&portfolioId=${encodeURIComponent(portfolio.id)}`;
      }}
      onViewPortfolio={(portfolio) => {
        window.location.href = `/p/${encodeURIComponent(portfolio.slug || portfolio.id)}`;
      }}
      onCopyShareUrl={(portfolioOrId) => {
        const target =
          typeof portfolioOrId === "string"
            ? portfolios.find((p) => p.id === portfolioOrId)
            : portfolioOrId;
        const shareSlug = target?.slug || target?.id || portfolioOrId;
        const shareUrl = `${window.location.origin}/p/${encodeURIComponent(shareSlug)}`;
        navigator.clipboard.writeText(shareUrl);
      }}
      onNotify={(message) => {
        alert(message);
      }}
    />
  );
}
  if (path === "/my-portfolios") {
    return <MyPortfolios />;
  }

  if (path === "/templates") {
    return (
      <Templates
        setPage={setPage}
        onCreateNew={() => setPage("editor")}
        onUseTemplate={handleUseTemplate}
      />
    );
  }

  if (path === "/settings") {
    return (
      <Settings
        setPage={setPage}
        onPortfoliosChange={(updated) => setPortfolios(updated)}
      />
    );
  }

  if (path === "/published-portfolios") {
    return <PublishedPortfolios />;
  }

  if (path.startsWith("/p/")) {
    return <PublicPortfolio />;
  }

  if (published) {
  return (
    <PublishPage
      slug={publishedSlug}
      onBackToEditor={() => setPublished(false)}
    />
  );
}

  // --------------------------------
  // PREVIEW MODE
  // --------------------------------

  if (previewMode) {
    return (
      <div className="preview-screen">

     <div className="preview-toolbar">
  <button
    className="back-editor-button"
    onClick={() => {
      setPublished(false);
      setPreviewMode(false);
    }}
  >
    <ArrowLeft size={15} style={{ marginRight: "6px", verticalAlign: "middle" }} aria-hidden="true" /> Back to Editor
  </button>

  <button
    className="save-pdf-button"
    onClick={exportToPDF}
    disabled={isExportingPDF}
  >
    {isExportingPDF ? "Saving PDF..." : "Save as PDF"}
  </button>
</div>

        <PortfolioCanvas
          key={`preview-${canvasVersion}`}
          blocks={blocks}
          addBlock={addBlock}
          moveBlock={moveBlock}
          deleteBlock={deleteBlock}
          selectedBlockId={null}
          setSelectedBlockId={() => {}}
          theme={theme}
          font={font}
          accentColor={accentColor}
          layout={layout}
          spacing={spacing}
          background={background}
          socialLinks={socialLinks}
          previewMode={true}
          initialContent={content}
        />

      </div>
    );
  }

  // --------------------------------
  // MAIN EDITOR
  // --------------------------------

  return (
    <div className="app">

      <header className="topbar">
        <button
          className="back-dashboard-button"
          onClick={async () => {
            if (hasEditedRef.current && saveStatus === "Unsaved") {
              await saveDraftToMongo();
            }
            setPage("dashboard");
          }}
        >
          <ArrowLeft size={15} style={{ marginRight: "6px", verticalAlign: "middle" }} aria-hidden="true" /> Dashboard
        </button>

        <div className="brand">
          <BrandLogo size="sm" />
        </div>

        <div className="portfolio-name">
          <input
            type="text"
            className="portfolio-name-input"
            value={portfolioName}
            aria-label="Portfolio Name"
            onChange={(event) => {
              setPortfolioName(event.target.value);
              markUnsaved();
            }}
          />
        </div>

        <div className="topbar-actions">

          <button
            className="my-portfolios-button"
            onClick={() => {
              window.location.href =
                "/my-portfolios";
            }}
          >
            My Portfolios
          </button>

          <button
            className="templates-nav-button"
            onClick={() => setPage("templates")}
          >
            <LayoutTemplate size={15} aria-hidden="true" /> Templates
          </button>

          <button
            className="published-portfolios-button"
            onClick={() => {
              window.location.href =
                "/published-portfolios";
            }}
          >
            <Globe size={15} style={{ marginRight: "6px", verticalAlign: "middle" }} aria-hidden="true" /> Published
          </button>

                      <button
            className="logout-button"
            onClick={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              window.location.href = "/login";
            }}
          >
            Logout
          </button>


          <button
            className="undo-button"
            title="Undo"
            aria-label="Undo"
            disabled={historyIndex <= 0}
            onClick={handleUndo}
          >
            <Undo2 size={16} aria-hidden="true" />
          </button>

          <button
            className="redo-button"
            title="Redo"
            aria-label="Redo"
            disabled={historyIndex >= history.length - 1}
            onClick={handleRedo}
          >
            <Redo2 size={16} aria-hidden="true" />
          </button>

          <span
            className={`save-status ${
              saveStatus === "Saved" ? "is-saved" : ""
            }`}
            style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
          >
            {saveStatus === "Saved" && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
            {saveStatus}
          </span>

          <button
            className="preview-button"
            onClick={() =>
              setPreviewMode(true)
            }
          >
            Preview
          </button>

          <button
            className="publish-button"
            onClick={publishPortfolio}
          >
            Publish
          </button>

        </div>
      </header>

      <div className="editor-layout">

        <LeftSidebar
          addBlock={addBlock}
          blocks={blocks}
        />

        <div className="canvas-area">

          <PortfolioCanvas
            key={canvasVersion}
            blocks={blocks}
            addBlock={addBlock}
            moveBlock={moveBlock}
            deleteBlock={deleteBlock}
            selectedBlockId={selectedBlockId}
            setSelectedBlockId={
              setSelectedBlockId
            }
            theme={theme}
            font={font}
            accentColor={accentColor}
            layout={layout}
            spacing={spacing}
            background={background}
            socialLinks={socialLinks}
            previewMode={false}
            onDirty={markUnsaved}
            onLoadStarter={loadStarterTemplate}
            initialContent={content}
            onContentChange={handleContentChange}
          />

        </div>

        <RightSidebar
          theme={theme}
          setTheme={(val) => {
            setTheme(val);
            markUnsaved();
          }}
          font={font}
          setFont={(val) => {
            setFont(val);
            markUnsaved();
          }}
          accentColor={accentColor}
          setAccentColor={(val) => {
            setAccentColor(val);
            markUnsaved();
          }}
          layout={layout}
          setLayout={(val) => {
            setLayout(val);
            markUnsaved();
          }}
          spacing={spacing}
          setSpacing={(val) => {
            setSpacing(val);
            markUnsaved();
          }}
          background={background}
          setBackground={(val) => {
            setBackground(val);
            markUnsaved();
          }}
          socialLinks={socialLinks}
          setSocialLinks={(val) => {
            setSocialLinks(val);
            markUnsaved();
          }}
        />
      </div>
    </div>
  );
}

export default App;
