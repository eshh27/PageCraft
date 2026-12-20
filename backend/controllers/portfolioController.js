const mongoose = require("mongoose");
const Portfolio = require("../models/Portfolio");

function makeSlug(title, idStr) {
  const base = String(title || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const suffix = String(idStr || Date.now().toString(36)).slice(-4);
  return base ? `${base}-${suffix}` : `portfolio-${suffix}`;
}

function buildMeta(data = {}) {
  const title =
    (data.title || data.portfolioName || data.name || "Untitled Portfolio").trim() ||
    "Untitled Portfolio";
  const portfolioName =
    (data.portfolioName || data.title || data.name || "My Dev Portfolio").trim() ||
    "My Dev Portfolio";
  const profileName = (data.profileName || "").trim();
  const role = (data.profileTitle || data.role || "Portfolio").trim() || "Portfolio";
  const initial = (profileName[0] || title[0] || "P").toUpperCase();

  return { title, portfolioName, name: title, role, initial };
}

function formatPortfolio(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    id: String(obj._id),
    portfolioId: String(obj._id),
    status: obj.published ? "Published" : "Draft",
    views: obj.visitCount || 0,
    viewHistory: Array.isArray(obj.viewHistory) ? obj.viewHistory : [],
  };
}

async function getUserPortfolios(req, res) {
  try {
    const list = await Portfolio.find({ user: req.userId }).sort({
      updatedAt: -1,
    });
    return res.json(list.map(formatPortfolio));
  } catch (error) {
    console.error("Get user portfolios error:", error);
    return res.status(500).json({ message: "Failed to fetch portfolios" });
  }
}

async function getPortfolioById(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Portfolio not found" });
    }
    const portfolio = await Portfolio.findOne({ _id: id, user: req.userId });
    if (!portfolio) {
      return res.status(404).json({ message: "Portfolio not found" });
    }
    return res.json(formatPortfolio(portfolio));
  } catch (error) {
    console.error("Get portfolio by id error:", error);
    return res.status(500).json({ message: "Failed to fetch portfolio" });
  }
}

async function createPortfolio(req, res) {
  try {
    const data = req.body || {};
    const meta = buildMeta(data);
    const doc = new Portfolio({
      ...data,
      ...meta,
      user: req.userId,
      published: Boolean(data.published),
      publishedAt: data.published ? new Date() : null,
    });
    doc.slug = data.slug || makeSlug(meta.title, doc._id.toString());
    await doc.save();

    return res.status(201).json(formatPortfolio(doc));
  } catch (error) {
    console.error("Create portfolio error:", error);
    return res.status(500).json({ message: "Failed to create portfolio" });
  }
}

async function updatePortfolio(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    const existing = await Portfolio.findOne({ _id: id, user: req.userId });
    if (!existing) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    const data = req.body || {};
    const meta = buildMeta({ ...existing.toObject(), ...data });
    const updateFields = {
      ...data,
      ...meta,
    };
    delete updateFields._id;
    delete updateFields.user;

    if (!existing.slug) {
      updateFields.slug = makeSlug(meta.title, existing._id.toString());
    }

    const updated = await Portfolio.findOneAndUpdate(
      { _id: id, user: req.userId },
      { $set: updateFields },
      { new: true }
    );

    return res.json(formatPortfolio(updated));
  } catch (error) {
    console.error("Update portfolio error:", error);
    return res.status(500).json({ message: "Failed to update portfolio" });
  }
}

async function publishPortfolio(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    const existing = await Portfolio.findOne({ _id: id, user: req.userId });
    if (!existing) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    existing.published = true;
    existing.publishedAt = existing.publishedAt || new Date();
    if (!existing.slug) {
      existing.slug = makeSlug(existing.title, existing._id.toString());
    }
    await existing.save();

    return res.json(formatPortfolio(existing));
  } catch (error) {
    console.error("Publish portfolio error:", error);
    return res.status(500).json({ message: "Failed to publish portfolio" });
  }
}

async function togglePortfolioStatus(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    const existing = await Portfolio.findOne({ _id: id, user: req.userId });
    if (!existing) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    const nextPublished =
      typeof req.body?.published === "boolean"
        ? req.body.published
        : !existing.published;

    existing.published = nextPublished;
    if (nextPublished && !existing.publishedAt) {
      existing.publishedAt = new Date();
    }
    if (!existing.slug) {
      existing.slug = makeSlug(existing.title, existing._id.toString());
    }
    await existing.save();

    return res.json(formatPortfolio(existing));
  } catch (error) {
    console.error("Toggle status error:", error);
    return res.status(500).json({ message: "Failed to update portfolio status" });
  }
}

async function duplicatePortfolio(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    const source = await Portfolio.findOne({ _id: id, user: req.userId });
    if (!source) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    const sourceObj = source.toObject();
    delete sourceObj._id;
    delete sourceObj.createdAt;
    delete sourceObj.updatedAt;
    delete sourceObj.__v;

    const copyTitle = `${sourceObj.title || "Untitled Portfolio"} (Copy)`;
    const copy = new Portfolio({
      ...sourceObj,
      title: copyTitle,
      portfolioName: copyTitle,
      name: copyTitle,
      published: false,
      publishedAt: null,
      visitCount: 0,
      viewHistory: [],
      slug: undefined,
    });
    copy.slug = makeSlug(copyTitle, copy._id.toString());
    await copy.save();

    return res.status(201).json(formatPortfolio(copy));
  } catch (error) {
    console.error("Duplicate portfolio error:", error);
    return res.status(500).json({ message: "Failed to duplicate portfolio" });
  }
}

async function deletePortfolio(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    const deleted = await Portfolio.findOneAndDelete({
      _id: id,
      user: req.userId,
    });
    if (!deleted) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    return res.json({ message: "Portfolio deleted", id });
  } catch (error) {
    console.error("Delete portfolio error:", error);
    return res.status(500).json({ message: "Failed to delete portfolio" });
  }
}

async function deleteAllUserPortfolios(req, res) {
  try {
    await Portfolio.deleteMany({ user: req.userId });
    return res.json({ message: "All portfolios deleted" });
  } catch (error) {
    console.error("Delete all portfolios error:", error);
    return res.status(500).json({ message: "Failed to clear portfolios" });
  }
}

async function getPublicPortfolio(req, res) {
  try {
    const { slug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(slug)
      ? { $or: [{ slug }, { _id: slug }], published: true }
      : { slug, published: true };

    const portfolio = await Portfolio.findOne(query);
    if (!portfolio) {
      return res.status(404).json({ message: "Published portfolio not found" });
    }
    return res.json(formatPortfolio(portfolio));
  } catch (error) {
    console.error("Get public portfolio error:", error);
    return res.status(500).json({ message: "Failed to fetch public portfolio" });
  }
}

async function recordVisit(req, res) {
  try {
    const { slug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(slug)
      ? { $or: [{ slug }, { _id: slug }] }
      : { slug };

    const now = new Date().toISOString();
    const updated = await Portfolio.findOneAndUpdate(
      query,
      {
        $inc: { visitCount: 1 },
        $push: { viewHistory: now },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Portfolio not found" });
    }

    return res.json({
      visitCount: updated.visitCount,
      views: updated.visitCount,
    });
  } catch (error) {
    console.error("Record visit error:", error);
    return res.status(500).json({ message: "Failed to record visit" });
  }
}

module.exports = {
  getUserPortfolios,
  getPortfolioById,
  createPortfolio,
  updatePortfolio,
  publishPortfolio,
  togglePortfolioStatus,
  duplicatePortfolio,
  deletePortfolio,
  deleteAllUserPortfolios,
  getPublicPortfolio,
  recordVisit,
};
