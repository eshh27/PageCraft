const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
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
} = require("../controllers/portfolioController");

const router = express.Router();

router.get("/public/:slug", getPublicPortfolio);
router.post("/public/:slug/visit", recordVisit);

router.get("/user", authMiddleware, getUserPortfolios);
router.post("/", authMiddleware, createPortfolio);
router.delete("/", authMiddleware, deleteAllUserPortfolios);

router.get("/:id", authMiddleware, getPortfolioById);
router.put("/:id", authMiddleware, updatePortfolio);
router.post("/:id/publish", authMiddleware, publishPortfolio);
router.patch("/:id/status", authMiddleware, togglePortfolioStatus);
router.post("/:id/duplicate", authMiddleware, duplicatePortfolio);
router.delete("/:id", authMiddleware, deletePortfolio);

module.exports = router;
