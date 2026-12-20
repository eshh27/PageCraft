const mongoose = require("mongoose");

const portfolioSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, default: "Untitled Portfolio", trim: true },
    portfolioName: { type: String, default: "My Dev Portfolio", trim: true },
    name: { type: String, default: "" },
    role: { type: String, default: "Portfolio" },
    initial: { type: String, default: "P" },
    slug: { type: String, unique: true, sparse: true, trim: true },
    published: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
    visitCount: { type: Number, default: 0 },
    viewHistory: { type: [String], default: [] },
    preview: { type: String, default: "" },

    theme: { type: String, default: "alabaster" },
    font: { type: String, default: "inter" },
    accentColor: { type: String, default: "#18181b" },
    layout: { type: String, default: "standard" },
    spacing: { type: String, default: "normal" },
    background: { type: String, default: "#ffffff" },
    socialLinks: {
      github: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      website: { type: String, default: "" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
    },

    blocks: { type: [mongoose.Schema.Types.Mixed], default: [] },

    profileName: { type: String, default: "" },
    profileTitle: { type: String, default: "" },
    profileImage: { type: String, default: "" },
    aboutHeading: { type: String, default: "About Me" },
    aboutText: { type: String, default: "" },
    contactEmail: { type: String, default: "" },
    contactPhone: { type: String, default: "" },
    contactGithub: { type: String, default: "" },
    contactLinkedin: { type: String, default: "" },
    skills: { type: [String], default: [] },
    projects: { type: [mongoose.Schema.Types.Mixed], default: [] },
    experiences: { type: [mongoose.Schema.Types.Mixed], default: [] },
    education: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Portfolio", portfolioSchema);
