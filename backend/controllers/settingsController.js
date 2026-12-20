const User = require("../models/User");

const DEFAULT_SETTINGS = {
  name: "",
  email: "",
  role: "",
  bio: "",
  defaultTheme: "indigo",
  defaultFont: "inter",
  defaultLayout: "standard",
};

async function getSettings(req, res) {
  try {
    const user = await User.findById(req.userId).select("settings");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({
      ...DEFAULT_SETTINGS,
      ...(user.settings ? user.settings.toObject() : {}),
    });
  } catch (error) {
    console.error("Get settings error:", error);
    return res.status(500).json({ message: "Failed to load settings" });
  }
}

async function updateSettings(req, res) {
  try {
    const body = req.body || {};
    const nextSettings = {
      name: typeof body.name === "string" ? body.name : "",
      email: typeof body.email === "string" ? body.email : "",
      role: typeof body.role === "string" ? body.role : "",
      bio: typeof body.bio === "string" ? body.bio : "",
      defaultTheme:
        typeof body.defaultTheme === "string" ? body.defaultTheme : "indigo",
      defaultFont:
        typeof body.defaultFont === "string" ? body.defaultFont : "inter",
      defaultLayout:
        typeof body.defaultLayout === "string" ? body.defaultLayout : "standard",
    };

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: { settings: nextSettings } },
      { new: true }
    ).select("settings");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({
      ...DEFAULT_SETTINGS,
      ...(user.settings ? user.settings.toObject() : {}),
    });
  } catch (error) {
    console.error("Update settings error:", error);
    return res.status(500).json({ message: "Failed to save settings" });
  }
}

module.exports = { getSettings, updateSettings };
