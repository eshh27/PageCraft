const API_BASE = "http://localhost:5000/api";
const API_URL = `${API_BASE}/portfolios`;
const SETTINGS_URL = `${API_BASE}/settings`;

function getAuthHeaders(includeJson = false) {
  const token = localStorage.getItem("token");
  const headers = {};
  if (includeJson) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function normalizePortfolio(portfolio) {
  if (!portfolio) return null;
  const id = portfolio.id || portfolio._id;
  const title =
    portfolio.title ||
    portfolio.portfolioName ||
    portfolio.name ||
    "Untitled Portfolio";
  const role = portfolio.role || portfolio.profileTitle || "Portfolio";
  const initial =
    portfolio.initial ||
    (portfolio.profileName || title || "P").trim().charAt(0).toUpperCase();

  return {
    ...portfolio,
    id,
    portfolioId: id,
    title,
    portfolioName: portfolio.portfolioName || title,
    role,
    initial,
    status: portfolio.published ? "Published" : "Draft",
    views: portfolio.views ?? portfolio.visitCount ?? 0,
    viewHistory: Array.isArray(portfolio.viewHistory)
      ? portfolio.viewHistory
      : [],
  };
}

export async function fetchPortfolios() {
  const response = await fetch(`${API_URL}/user`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch portfolios");
  }

  const data = await response.json();
  return Array.isArray(data) ? data.map(normalizePortfolio) : [];
}

export async function createPortfolio(data) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Failed to create portfolio");
  }

  return normalizePortfolio(await response.json());
}

export async function updatePortfolio(id, data) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Failed to update portfolio");
  }

  return normalizePortfolio(await response.json());
}

export async function publishPortfolioApi(id) {
  const response = await fetch(`${API_URL}/${id}/publish`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to publish portfolio");
  }

  return normalizePortfolio(await response.json());
}

export async function togglePortfolioStatusApi(id, published) {
  const response = await fetch(`${API_URL}/${id}/status`, {
    method: "PATCH",
    headers: getAuthHeaders(true),
    body: JSON.stringify(
      typeof published === "boolean" ? { published } : {}
    ),
  });

  if (!response.ok) {
    throw new Error("Failed to update portfolio status");
  }

  return normalizePortfolio(await response.json());
}

export async function duplicatePortfolioApi(id) {
  const response = await fetch(`${API_URL}/${id}/duplicate`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to duplicate portfolio");
  }

  return normalizePortfolio(await response.json());
}

export async function deletePortfolioApi(id) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to delete portfolio");
  }

  return await response.json();
}

export async function deleteAllPortfoliosApi() {
  const response = await fetch(API_URL, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to clear portfolios");
  }

  return await response.json();
}

export async function fetchPortfolioById(id) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch portfolio");
  }

  return normalizePortfolio(await response.json());
}

export async function fetchPublicPortfolio(slug) {
  const response = await fetch(
    `${API_URL}/public/${encodeURIComponent(slug)}`,
    {
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch public portfolio");
  }

  return normalizePortfolio(await response.json());
}

export async function recordPortfolioVisit(slugOrId) {
  if (!slugOrId) return;
  try {
    await fetch(
      `${API_URL}/public/${encodeURIComponent(slugOrId)}/visit`,
      {
        method: "POST",
      }
    );
  } catch {
    /* ignore if offline or endpoint unavailable */
  }
}

export async function fetchSettingsApi() {
  const response = await fetch(SETTINGS_URL, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch settings");
  }

  return await response.json();
}

export async function saveSettingsApi(settings) {
  const response = await fetch(SETTINGS_URL, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify(settings),
  });

  if (!response.ok) {
    throw new Error("Failed to save settings");
  }

  return await response.json();
}
