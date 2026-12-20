import { ArrowUp, ArrowDown, Trash2, Camera, Globe, Mail, X, ArrowUpRight, Link2, Phone, GripVertical, Sparkles, Plus } from "lucide-react";
import { useState, useEffect, useCallback } from "react";

function parseHexColor(hex) {
  if (!hex || typeof hex !== "string" || !hex.startsWith("#")) return null;
  let clean = hex.slice(1).trim();
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return null;
  return { r, g, b };
}

function mixHexColors(primaryHex, baseHex, primaryWeight) {
  const p = parseHexColor(primaryHex);
  const b = parseHexColor(baseHex);
  if (!p || !b) return baseHex;
  const w = Math.max(0, Math.min(1, primaryWeight));
  const r = Math.round(p.r * w + b.r * (1 - w));
  const g = Math.round(p.g * w + b.g * (1 - w));
  const bl = Math.round(p.b * w + b.b * (1 - w));
  return `rgb(${r}, ${g}, ${bl})`;
}

function hexToRgba(hex, alpha) {
  const c = parseHexColor(hex);
  if (!c) return `rgba(24, 24, 27, ${alpha})`;
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})`;
}

function isDarkSurface(bg) {
  if (!bg || typeof bg !== "string") return false;
  const hexMatches = bg.match(/#[0-9a-fA-F]{3,6}\b/g);
  if (!hexMatches || hexMatches.length === 0) return false;

  let totalLuminance = 0;
  let validCount = 0;

  for (const rawHex of hexMatches) {
    let hex = rawHex.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("");
    }
    if (hex.length !== 6) continue;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    totalLuminance += (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    validCount += 1;
  }

  if (validCount === 0) return false;
  return totalLuminance / validCount < 0.45;
}

const SIDEBAR_BLOCK_TYPES = new Set([
  "Header",
  "Skills",
  "Education",
  "Contact",
]);

function PortfolioCanvas({
  blocks,
  addBlock,
  moveBlock,
  deleteBlock,
  selectedBlockId,
  setSelectedBlockId,
  theme,
  font,
  accentColor,
  layout,
  spacing,
  background,
  socialLinks,
  previewMode,
  onDirty,
  onLoadStarter,
  initialContent,
  onContentChange,
}) {

  // =========================
  // PROFILE
  // =========================

  const [profileName, setProfileName] = useState(
    () => initialContent?.profileName || "Your Name"
  );

  const [profileTitle, setProfileTitle] = useState(
    () => initialContent?.profileTitle || "Your Professional Title"
  );

  const [profileImage, setProfileImage] = useState(
    () => initialContent?.profileImage || null
  );

  const [imageError, setImageError] = useState("");

  const getInitials = (name) => {
    const words = name.trim().split(/\s+/).filter(Boolean);

    if (words.length === 0) return "A";

    if (words.length === 1) {
      return words[0].charAt(0).toUpperCase();
    }

    return (
      words[0].charAt(0) + words[words.length - 1].charAt(0)
    ).toUpperCase();
  };

  const handleProfileImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setImageError("Please select a valid image file (PNG, JPG, WebP).");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setProfileImage(reader.result);
      onDirty?.();
    };

    reader.readAsDataURL(file);
  };

  const removeProfileImage = () => {
    setProfileImage(null);
    onDirty?.();
  };

  const normalizeUrl = (url) => {
    if (!url) return "";

    if (!/^https?:\/\//i.test(url)) {
      return `https://${url}`;
    }

    return url;
  };

  // =========================
  // ABOUT
  // =========================

  const [aboutHeading, setAboutHeading] = useState(
    () => initialContent?.aboutHeading || "About Me"
  );

  const [aboutText, setAboutText] = useState(
    () =>
      initialContent?.aboutText ||
      "Add a short introduction about yourself..."
  );

  // =========================
  // CONTACT
  // =========================

  const [contactEmail, setContactEmail] = useState(
    () =>
      initialContent?.contactEmail ||
      "alex@example.com"
  );

  const [contactPhone, setContactPhone] = useState(
    () =>
      initialContent?.contactPhone ||
      "+1 (555) 234-5678"
  );

  const [contactGithub, setContactGithub] = useState(
    () =>
      initialContent?.contactGithub ||
      socialLinks?.github ||
      "github.com/username"
  );

  const [contactLinkedin, setContactLinkedin] = useState(
    () =>
      initialContent?.contactLinkedin ||
      socialLinks?.linkedin ||
      "linkedin.com/in/username"
  );

  // =========================
  // SKILLS
  // =========================

  const [skills, setSkills] = useState(() => {
    const saved = initialContent?.skills;
    return Array.isArray(saved) && saved.length > 0 ? saved : ["Add Skill"];
  });

  const addSkill = () => {
    setSkills((currentSkills) => [
      ...currentSkills,
      "New Skill",
    ]);
    onDirty?.();
  };

  // =========================
  // PROJECTS
  // =========================

  const [projects, setProjects] = useState(() => {
    const saved = initialContent?.projects;

    return Array.isArray(saved) && saved.length > 0
      ? saved
      : [
          {
            id: 1,
            title: "Project Title",
            description:
              "Add a short summary of what you built and the impact it had...",
            tags: ["React", "TypeScript"],
            link: "",
          },
        ];
  });

  const addProject = () => {
    setProjects((currentProjects) => [
      ...currentProjects,
      {
        id: Date.now(),
        title: "Project Title",
        description:
          "Add a short summary of what you built and the impact it had...",
        tags: ["React"],
        link: "",
      },
    ]);
    onDirty?.();
  };

  // =========================
  // EXPERIENCE
  // =========================

  const [experiences, setExperiences] = useState(() => {
    const saved = initialContent?.experiences;

    return Array.isArray(saved) && saved.length > 0
      ? saved
      : [
          {
            id: 1,
            title: "Job Title",
            details:
              "Company Name · Start Year — End Year",
            summary:
              "Describe your key responsibilities, tech stack, or measurable results...",
          },
        ];
  });

  const addExperience = () => {
    setExperiences((currentExperiences) => [
      ...currentExperiences,
      {
        id: Date.now(),
        title: "Job Title",
        details:
          "Company Name · Start Year — End Year",
        summary:
          "Describe your key responsibilities, tech stack, or measurable results...",
      },
    ]);
    onDirty?.();
  };

  // =========================
  // EDUCATION
  // =========================

  const [education, setEducation] = useState(() => {
    const saved = initialContent?.education;

    return Array.isArray(saved) && saved.length > 0
      ? saved
      : [
          {
            id: 1,
            degree: "Degree / Course",
            details:
              "Institution Name · Start Year — End Year",
            summary: "",
          },
        ];
  });

  const addEducation = () => {
    setEducation((currentEducation) => [
      ...currentEducation,
      {
        id: Date.now(),
        degree: "Degree / Course",
        details:
          "Institution Name · Start Year — End Year",
        summary: "",
      },
    ]);
    onDirty?.();
  };

  useEffect(() => {
    onContentChange?.({
      profileName,
      profileTitle,
      profileImage: profileImage || "",
      aboutHeading,
      aboutText,
      contactEmail,
      contactPhone,
      contactGithub,
      contactLinkedin,
      skills,
      projects,
      experiences,
      education,
    });
  }, [
    onContentChange,
    profileName,
    profileTitle,
    profileImage,
    aboutHeading,
    aboutText,
    contactEmail,
    contactPhone,
    contactGithub,
    contactLinkedin,
    skills,
    projects,
    experiences,
    education,
  ]);

  // =========================
  // DELETE BLOCK
  // =========================

  const handleDeleteBlock = useCallback(
    (blockId) => {
      const confirmed = window.confirm(
        "Delete this block?"
      );

      if (!confirmed) return;

      deleteBlock(blockId);
      setSelectedBlockId(null);
    },
    [deleteBlock, setSelectedBlockId]
  );

  useEffect(() => {
    if (previewMode) return;
    const handleKeyDown = (event) => {
      if (!selectedBlockId) return;

      const activeElement = document.activeElement;
      if (activeElement && activeElement.isContentEditable) return;
      if (event.key === "Delete") {
        const confirmed = window.confirm("Delete this block?");
        if (!confirmed) return;
        deleteBlock(selectedBlockId);
        setSelectedBlockId(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [selectedBlockId, handleDeleteBlock]);

  // =========================
  // TEXT SELECTION
  // =========================

  const selectTextOnFocus = (event) => {
    if (previewMode) return;

    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(event.target);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  // =========================
  // RENDER BLOCK
  // =========================

  const renderBlock = (block, index) => {

    const handleDragStart = (event) => {
      event.dataTransfer.setData("canvasIndex", String(index));
      event.dataTransfer.setData("blockType", "");
    };

    const handleDrop = (event) => {
      event.preventDefault();

      const canvasIndex =
        event.dataTransfer.getData("canvasIndex");

      if (canvasIndex === "") return;

      const fromIndex = Number(canvasIndex);
      if (!Number.isNaN(fromIndex) && fromIndex !== index) {
        moveBlock(fromIndex, index);
      }
    };

    const deleteButton =
      !previewMode &&
      selectedBlockId === block.id ? (
        <div
          className="block-toolbar delete-block-button"
          onMouseDown={(event) => {
            event.stopPropagation();
          }}
        >
          <button
            type="button"
            className="block-toolbar-btn"
            title="Move block up"
            disabled={index === 0}
            onClick={(event) => {
              event.stopPropagation();
              moveBlock(index, index - 1);
            }}
          >
            <ArrowUp size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="block-toolbar-btn"
            title="Move block down"
            disabled={index === blocks.length - 1}
            onClick={(event) => {
              event.stopPropagation();
              moveBlock(index, index + 1);
            }}
          >
            <ArrowDown size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="block-toolbar-btn block-toolbar-delete"
            title="Delete block"
            onClick={(event) => {
              event.stopPropagation();
              handleDeleteBlock(block.id);
            }}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null;

    // HEADER
    if (block.type === "Header") {
      return (
        <section
          className={`portfolio-header ${
            !previewMode && selectedBlockId === block.id ? "selected-block" : ""
          }`}
          key={block.id}
          draggable={!previewMode}
          onDragStart={handleDragStart}
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={handleDrop}
          onClick={() => {
            if (!previewMode) {
              setSelectedBlockId(block.id);
            }
          }}
        >
          {deleteButton}

          <div className="profile-wrapper">
            <label
              className={`profile-circle ${
                profileImage
                  ? "has-profile-image"
                  : ""
              }`}
              onClick={(event) => {
                event.stopPropagation();

                if (previewMode) {
                  event.preventDefault();
                }
              }}
            >
              {profileImage ? (
                <img
                  src={profileImage}
                  alt="Profile"
                  className="profile-image"
                />
              ) : (
                <span className="profile-initials">
                  {getInitials(profileName)}
                </span>
              )}

              {!previewMode && (
                <div className="profile-overlay">
                  <Camera size={18} aria-hidden="true" />
                  <span>Change photo</span>
                </div>
              )}

              {!previewMode && (
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProfileImageChange}
                  hidden
                />
              )}
            </label>

            {profileImage && !previewMode && (
              <button
                className="remove-photo-button"
                onClick={(event) => {
                  event.stopPropagation();
                  removeProfileImage();
                }}
              >
                Remove
              </button>
            )}
            {imageError && !previewMode && (
              <p
                style={{
                  color: "#fecaca",
                  fontSize: "12px",
                  marginTop: "6px",
                }}
                role="alert"
              >
                {imageError}
              </p>
            )}
          </div>

          <div className="header-info">
            <h1
              contentEditable={!previewMode}
              suppressContentEditableWarning
              onFocus={selectTextOnFocus}
              onBlur={(event) => {
                setProfileName(event.currentTarget.textContent || "");
              }}
            >
              {profileName}
            </h1>

            <p
              contentEditable={!previewMode}
              suppressContentEditableWarning
              onFocus={selectTextOnFocus}
              onBlur={(event) => {
                setProfileTitle(
                  event.currentTarget.textContent || ""
                );
              }}
            >
              {profileTitle}
            </p>

            <div className="social-icons">

              <a
                href={
                  normalizeUrl(socialLinks.github) || "#"
                }
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => {
                  event.stopPropagation();

                  if (!socialLinks.github) {
                    event.preventDefault();
                  }
                }}
                title="GitHub"
              >
                <svg
                  className="github-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M12 .5C5.65.5.5 5.65.5 12c0 5.09 3.29 9.4 7.86 10.92.58.11.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.53-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.47.11-3.06 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.77.11 3.06.73.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.41-5.25 5.69.41.36.78 1.07.78 2.16v3.2c0 .31.21.67.8.56A10.99 10.99 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
                  />
                </svg>
              </a>

              <a
                href={
                  normalizeUrl(socialLinks.linkedin) || "#"
                }
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => {
                  event.stopPropagation();

                  if (!socialLinks.linkedin) {
                    event.preventDefault();
                  }
                }}
                title="LinkedIn"
              >
                in
              </a>

              <a
                href={
                  normalizeUrl(socialLinks.website) || "#"
                }
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => {
                  event.stopPropagation();

                  if (!socialLinks.website) {
                    event.preventDefault();
                  }
                }}
                title="Website"
              >
                <Globe size={16} aria-hidden="true" />
              </a>

              <a
                href={
                  socialLinks.email
                    ? `mailto:${socialLinks.email}`
                    : "#"
                }
                onClick={(event) => {
                  event.stopPropagation();

                  if (!socialLinks.email) {
                    event.preventDefault();
                  }
                }}
                title="Email"
              >
                <Mail size={16} aria-hidden="true" />
              </a>

            </div>
          </div>
        </section>
      );
    }

    // ABOUT
    if (block.type === "About") {
      return (
        <section
          className={`portfolio-section section-about ${
            selectedBlockId === block.id
              ? "selected-block"
              : ""
          }`}
          key={block.id}
          draggable={!previewMode}
          onDragStart={handleDragStart}
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={handleDrop}
          onClick={() => {
            if (!previewMode) {
              setSelectedBlockId(block.id);
            }
          }}
        >
          {deleteButton}

          <h2
            contentEditable={!previewMode}
            suppressContentEditableWarning
            onFocus={selectTextOnFocus}
            onBlur={(event) => {
              setAboutHeading(
                event.currentTarget.textContent || ""
              );
            }}
          >
            {aboutHeading}
          </h2>

          <p
            contentEditable={!previewMode}
            suppressContentEditableWarning
            onFocus={selectTextOnFocus}
            onBlur={(event) => {
              setAboutText(
                event.currentTarget.textContent || ""
              );
            }}
          >
            {aboutText}
          </p>
        </section>
      );
    }

    // SKILLS
    if (block.type === "Skills") {
      return (
        <section
          className={`portfolio-section section-skills ${
            selectedBlockId === block.id
              ? "selected-block"
              : ""
          }`}
          key={block.id}
          draggable={!previewMode}
          onDragStart={handleDragStart}
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={handleDrop}
          onClick={() => {
            if (!previewMode) {
              setSelectedBlockId(block.id);
            }
          }}
        >
          {deleteButton}

          <h2>Skills</h2>

          <div className="skills">
            {skills.map((skill, skillIndex) => (
              <div className="skill-item" key={skillIndex}>
                <span
                  contentEditable={!previewMode}
                  suppressContentEditableWarning
                  onFocus={selectTextOnFocus}
                  onBlur={(event) => {
                    const value =
                      event.currentTarget.textContent ||
                      "";

                    setSkills((currentSkills) =>
                      currentSkills.map(
                        (item, index) =>
                          index === skillIndex
                            ? value
                            : item
                      )
                    );
                  }}
                >
                  {skill}
                </span>

                {!previewMode && (
                  <button
                    className="delete-item-button"
                    onMouseDown={(event) =>
                      event.stopPropagation()
                    }
                    onClick={(event) => {
                      event.stopPropagation();

                      setSkills((currentSkills) =>
                        currentSkills.filter(
                          (_, index) =>
                            index !== skillIndex
                        )
                      );
                      onDirty?.();
                    }}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}

            {!previewMode && (
              <button
                className="add-skill-button"
                onClick={(event) => {
                  event.stopPropagation();
                  addSkill();
                }}
              >
                + Add Skill
              </button>
            )}
          </div>
        </section>
      );
    }

    // PROJECTS
    if (block.type === "Projects") {
      return (
        <section
          className={`portfolio-section section-projects ${
            selectedBlockId === block.id
              ? "selected-block"
              : ""
          }`}
          key={block.id}
          draggable={!previewMode}
          onDragStart={handleDragStart}
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={handleDrop}
          onClick={() => {
            if (!previewMode) {
              setSelectedBlockId(block.id);
            }
          }}
        >
          {deleteButton}

          <h2>Projects</h2>

          <div className="projects">
            {projects.map((project) => (
              <div
                className="project-card"
                key={project.id}
              >
                {!previewMode && (
                  <button
                    className="delete-item-button"
                    onMouseDown={(event) =>
                      event.stopPropagation()
                    }
                    onClick={(event) => {
                      event.stopPropagation();

                      setProjects(
                        (currentProjects) =>
                          currentProjects.filter(
                            (item) =>
                              item.id !== project.id
                          )
                      );
                      onDirty?.();
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                )}

                <h3
                  contentEditable={!previewMode}
                  suppressContentEditableWarning
                  onFocus={selectTextOnFocus}
                  onBlur={(event) => {
                    const value =
                      event.currentTarget.textContent ||
                      "";

                    setProjects(
                      (currentProjects) =>
                        currentProjects.map((item) =>
                          item.id === project.id
                            ? {
                                ...item,
                                title: value,
                              }
                            : item
                        )
                    );
                  }}
                >
                  {project.title}
                </h3>

                <p
                  contentEditable={!previewMode}
                  suppressContentEditableWarning
                  onFocus={selectTextOnFocus}
                  onBlur={(event) => {
                    const value =
                      event.currentTarget.textContent ||
                      "";

                    setProjects(
                      (currentProjects) =>
                        currentProjects.map((item) =>
                          item.id === project.id
                            ? {
                                ...item,
                                description: value,
                              }
                            : item
                        )
                    );
                  }}
                >
                  {project.description}
                </p>

                {/* PROJECT TAGS */}
                {((Array.isArray(project.tags) && project.tags.length > 0) || !previewMode) && (
                  <div className="project-tags">
                    {(project.tags || []).map((tag, tagIdx) => (
                      <div className="project-tag-pill" key={tagIdx}>
                        <span
                          contentEditable={!previewMode}
                          suppressContentEditableWarning
                          onFocus={selectTextOnFocus}
                          onBlur={(event) => {
                            const value = event.currentTarget.textContent || "";
                            setProjects((currentProjects) =>
                              currentProjects.map((item) =>
                                item.id === project.id
                                  ? {
                                      ...item,
                                      tags: (item.tags || []).map((t, i) =>
                                        i === tagIdx ? value : t
                                      ),
                                    }
                                  : item
                              )
                            );
                          }}
                        >
                          {tag}
                        </span>
                        {!previewMode && (
                          <button
                            type="button"
                            className="delete-tag-button"
                            onMouseDown={(event) => event.stopPropagation()}
                            onClick={(event) => {
                              event.stopPropagation();
                              setProjects((currentProjects) =>
                                currentProjects.map((item) =>
                                  item.id === project.id
                                    ? {
                                        ...item,
                                        tags: (item.tags || []).filter(
                                          (_, i) => i !== tagIdx
                                        ),
                                      }
                                    : item
                                )
                              );
                              onDirty?.();
                            }}
                          >
                            <X size={12} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}

                    {!previewMode && (
                      <button
                        type="button"
                        className="add-tag-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setProjects((currentProjects) =>
                            currentProjects.map((item) =>
                              item.id === project.id
                                ? {
                                    ...item,
                                    tags: [...(item.tags || []), "Tag"],
                                  }
                                : item
                            )
                          );
                          onDirty?.();
                        }}
                      >
                        + Tag
                      </button>
                    )}
                  </div>
                )}

                {/* PROJECT LINK */}
                {previewMode ? (
                  project.link && (
                    <a
                      className="project-link-pill"
                      href={normalizeUrl(project.link)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(event) => event.stopPropagation()}
                    >
                      View Project <ArrowUpRight size={14} style={{ marginLeft: "4px", verticalAlign: "middle" }} aria-hidden="true" />
                    </a>
                  )
                ) : (
                  <div
                    className="project-link-editor"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <span><Link2 size={14} aria-hidden="true" /></span>
                    <input
                      type="url"
                      placeholder="https://github.com/project-link"
                      value={project.link || ""}
                      onChange={(event) => {
                        const value = event.target.value;
                        setProjects((currentProjects) =>
                          currentProjects.map((item) =>
                            item.id === project.id
                              ? { ...item, link: value }
                              : item
                          )
                        );
                        onDirty?.();
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          {!previewMode && (
            <button
              className="add-project-button"
              onClick={(event) => {
                event.stopPropagation();
                addProject();
              }}
            >
              + Add Project
            </button>
          )}
        </section>
      );
    }

    // EXPERIENCE
    if (block.type === "Experience") {
      return (
        <section
          className={`portfolio-section section-experience ${
            selectedBlockId === block.id
              ? "selected-block"
              : ""
          }`}
          key={block.id}
          draggable={!previewMode}
          onDragStart={handleDragStart}
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={handleDrop}
          onClick={() => {
            if (!previewMode) {
              setSelectedBlockId(block.id);
            }
          }}
        >
          {deleteButton}

          <h2>Experience</h2>

          {experiences.map((experience) => (
            <div
              className="experience-item"
              key={experience.id}
            >
              {!previewMode && (
  <button
    className="delete-item-button experience-delete-button"
    onMouseDown={(event) =>
      event.stopPropagation()
    }
    onClick={(event) => {
      event.stopPropagation();

      setExperiences(
        (currentExperiences) =>
          currentExperiences.filter(
            (item) =>
              item.id !== experience.id
          )
      );
      onDirty?.();
    }}
  >
    <Trash2 size={14} aria-hidden="true" />
  </button>
)}
              

              <h3
                contentEditable={!previewMode}
                suppressContentEditableWarning
                onFocus={selectTextOnFocus}
                onBlur={(event) => {
                  const value =
                    event.currentTarget.textContent ||
                    "";

                  setExperiences(
                    (currentExperiences) =>
                      currentExperiences.map((item) =>
                        item.id === experience.id
                          ? {
                              ...item,
                              title: value,
                            }
                          : item
                      )
                  );
                }}
              >
                {experience.title}
              </h3>

              <p
                contentEditable={!previewMode}
                suppressContentEditableWarning
                onFocus={selectTextOnFocus}
                onBlur={(event) => {
                  const value =
                    event.currentTarget.textContent ||
                    "";

                  setExperiences(
                    (currentExperiences) =>
                      currentExperiences.map((item) =>
                        item.id === experience.id
                          ? {
                              ...item,
                              details: value,
                            }
                          : item
                      )
                  );
                }}
              >
                {experience.details}
              </p>

              {(experience.summary || !previewMode) && (
                <p
                  className="item-summary"
                  contentEditable={!previewMode}
                  suppressContentEditableWarning
                  onFocus={selectTextOnFocus}
                  onBlur={(event) => {
                    const value =
                      event.currentTarget.textContent || "";

                    setExperiences((currentExperiences) =>
                      currentExperiences.map((item) =>
                        item.id === experience.id
                          ? { ...item, summary: value }
                          : item
                      )
                    );
                  }}
                >
                  {experience.summary ||
                    "Describe your key impact or responsibilities..."}
                </p>
              )}
            </div>
          ))}

          {!previewMode && (
            <button
              className="add-experience-button"
              onClick={(event) => {
                event.stopPropagation();
                addExperience();
              }}
            >
              + Add Experience
            </button>
          )}
        </section>
      );
    }

    // EDUCATION
    if (block.type === "Education") {
      return (
        <section
          className={`portfolio-section section-education ${
            selectedBlockId === block.id
              ? "selected-block"
              : ""
          }`}
          key={block.id}
          draggable={!previewMode}
          onDragStart={handleDragStart}
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={handleDrop}
          onClick={() => {
            if (!previewMode) {
              setSelectedBlockId(block.id);
            }
          }}
        >
          {deleteButton}

          <h2>Education</h2>

          {education.map((item) => (
            <div
              className="experience-item"
              key={item.id}
            >
              {!previewMode && (
                <button
                  className="delete-item-button"
                  onMouseDown={(event) =>
                    event.stopPropagation()
                  }
                  onClick={(event) => {
                    event.stopPropagation();

                    setEducation(
                      (currentEducation) =>
                        currentEducation.filter(
                          (educationItem) =>
                            educationItem.id !==
                            item.id
                        )
                    );
                    onDirty?.();
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              )}

              <h3
                contentEditable={!previewMode}
                suppressContentEditableWarning
                onFocus={selectTextOnFocus}
                onBlur={(event) => {
                  const value =
                    event.currentTarget.textContent ||
                    "";

                  setEducation(
                    (currentEducation) =>
                      currentEducation.map(
                        (educationItem) =>
                          educationItem.id === item.id
                            ? {
                                ...educationItem,
                                degree: value,
                              }
                            : educationItem
                      )
                  );
                }}
              >
                {item.degree}
              </h3>

              <p
                contentEditable={!previewMode}
                suppressContentEditableWarning
                onFocus={selectTextOnFocus}
                onBlur={(event) => {
                  const value =
                    event.currentTarget.textContent ||
                    "";

                  setEducation(
                    (currentEducation) =>
                      currentEducation.map(
                        (educationItem) =>
                          educationItem.id === item.id
                            ? {
                                ...educationItem,
                                details: value,
                              }
                            : educationItem
                      )
                  );
                }}
              >
                {item.details}
              </p>

              {(item.summary || !previewMode) && (
                <p
                  className="item-summary"
                  contentEditable={!previewMode}
                  suppressContentEditableWarning
                  onFocus={selectTextOnFocus}
                  onBlur={(event) => {
                    const value =
                      event.currentTarget.textContent || "";

                    setEducation((currentEducation) =>
                      currentEducation.map((educationItem) =>
                        educationItem.id === item.id
                          ? { ...educationItem, summary: value }
                          : educationItem
                      )
                    );
                  }}
                >
                  {item.summary || "Coursework, honors, or focus area..."}
                </p>
              )}
            </div>
          ))}

          {!previewMode && (
            <button
              className="add-education-button"
              onClick={(event) => {
                event.stopPropagation();
                addEducation();
              }}
            >
              + Add Education
            </button>
          )}
        </section>
      );
    }

    // =========================
    // CONTACT
    // =========================

    if (block.type === "Contact") {
      return (
        <section
          className={`portfolio-section section-contact contact-section ${
            selectedBlockId === block.id
              ? "selected-block"
              : ""
          }`}
          key={block.id}
          draggable={!previewMode}
          onDragStart={handleDragStart}
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={handleDrop}
          onClick={() => {
            if (!previewMode) {
              setSelectedBlockId(block.id);
            }
          }}
        >
          {deleteButton}

          <h2>Contact</h2>

          <div className="contact-items">

            <div className="contact-item">
              <div className="contact-icon">
                <Mail size={16} aria-hidden="true" />
              </div>

              <p
                contentEditable={!previewMode}
                suppressContentEditableWarning
                onFocus={selectTextOnFocus}
                onBlur={(event) => {
                  setContactEmail(
                    event.currentTarget.textContent ||
                      ""
                  );
                }}
              >
                {contactEmail}
              </p>
            </div>

            <div className="contact-item">
              <div className="contact-icon">
                <Phone size={16} aria-hidden="true" />
              </div>

              <p
                contentEditable={!previewMode}
                suppressContentEditableWarning
                onFocus={selectTextOnFocus}
                onBlur={(event) => {
                  setContactPhone(
                    event.currentTarget.textContent ||
                      ""
                  );
                }}
              >
                {contactPhone}
              </p>
            </div>

            <div className="contact-item">
              <div className="contact-icon">
                <svg
                  className="github-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M12 .5C5.65.5.5 5.65.5 12c0 5.09 3.29 9.4 7.86 10.92.58.11.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.53-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.47.11-3.06 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.77.11 3.06.73.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.41-5.25 5.69.41.36.78 1.07.78 2.16v3.2c0 .31.21.67.8.56A10.99 10.99 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
                  />
                </svg>
              </div>

              {previewMode && normalizeUrl(contactGithub) ? (
                <a
                  className="contact-link"
                  href={normalizeUrl(contactGithub)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {contactGithub}
                </a>
              ) : (
                <p
                  contentEditable={!previewMode}
                  suppressContentEditableWarning
                  onFocus={selectTextOnFocus}
                  onBlur={(event) => {
                    setContactGithub(
                      event.currentTarget.textContent || ""
                    );
                  }}
                >
                  {contactGithub}
                </p>
              )}
            </div>

            <div className="contact-item">
              <div className="contact-icon contact-linkedin-icon">
                in
              </div>

              {previewMode && normalizeUrl(contactLinkedin) ? (
                <a
                  className="contact-link"
                  href={normalizeUrl(contactLinkedin)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {contactLinkedin}
                </a>
              ) : (
                <p
                  contentEditable={!previewMode}
                  suppressContentEditableWarning
                  onFocus={selectTextOnFocus}
                  onBlur={(event) => {
                    setContactLinkedin(
                      event.currentTarget.textContent || ""
                    );
                  }}
                >
                  {contactLinkedin}
                </p>
              )}
            </div>

          </div>
        </section>
      );
    }

    return null;
  };

  // =========================
  // CANVAS DROP
  // =========================

  const handleCanvasDrop = (event) => {
    event.preventDefault();

    const canvasIndex =
      event.dataTransfer.getData("canvasIndex");

    const blockType =
      event.dataTransfer.getData("blockType");

    if (canvasIndex !== "") return;

    if (blockType) {
      addBlock(blockType);
    }
  };

  return (
    <main
      className="editor-area"
      onDragOver={(event) =>
        event.preventDefault()
      }
      onDrop={handleCanvasDrop}
    >
      {!previewMode && (
        <div className="canvas-instruction">
          <GripVertical size={14} style={{ marginRight: "4px", verticalAlign: "middle" }} aria-hidden="true" /> Click a block to edit · Use arrows to reorder
        </div>
      )}

      <div
        className={`portfolio-page theme-${theme} font-${font} layout-${layout} spacing-${spacing} ${
          isDarkSurface(background) ? "dark-surface" : ""
        } ${
          blocks.length === 0
            ? "empty-page"
            : ""
        }`}
        style={{
          "--accent-color": accentColor,
          "--portfolio-bg": background,
          "--accent-tint-light": mixHexColors(accentColor, "#ffffff", 0.11),
          "--accent-tint-icon": mixHexColors(accentColor, "#ffffff", 0.12),
          "--accent-tint-dark": mixHexColors(accentColor, "#0f172a", 0.18),
          "--accent-border-dark": hexToRgba(accentColor, 0.32),
          "--accent-border-hover": hexToRgba(accentColor, 0.45),
          "--accent-glow-22": hexToRgba(accentColor, 0.22),
          "--accent-border-obsidian": mixHexColors(accentColor, "#27272a", 0.4),
          "--accent-ring-obsidian": hexToRgba(accentColor, 0.65),
        }}
        onInput={() => {
          if (!previewMode) {
            onDirty?.();
          }
        }}
      >
        {blocks.length === 0 ? (
          <div className="empty-canvas">
            <div className="empty-canvas-icon">
              <Sparkles size={24} aria-hidden="true" />
            </div>

            <h2>
              Start building your portfolio
            </h2>

            <p>
              Choose a block from the library on the left, or load a ready-to-edit starter portfolio.
            </p>

            {onLoadStarter && (
              <button
                type="button"
                className="starter-template-button"
                onClick={onLoadStarter}
              >
                <Sparkles size={15} style={{ marginRight: "6px", verticalAlign: "middle" }} aria-hidden="true" /> Load Starter Portfolio
              </button>
            )}

            <div className="empty-canvas-hint">
              <span><Plus size={14} aria-hidden="true" /></span>
              Or add sections one by one
            </div>
          </div>
        ) : layout === "sidebar" ? (
          (() => {
            const indexedBlocks = blocks.map((block, index) => ({
              block,
              index,
            }));
            const sidebarBlocks = indexedBlocks.filter(({ block }) =>
              SIDEBAR_BLOCK_TYPES.has(block.type)
            );
            const mainBlocks = indexedBlocks.filter(
              ({ block }) => !SIDEBAR_BLOCK_TYPES.has(block.type)
            );

            if (sidebarBlocks.length > 0 && mainBlocks.length > 0) {
              return (
                <>
                  <div className="sidebar-column">
                    {sidebarBlocks.map(({ block, index }) =>
                      renderBlock(block, index)
                    )}
                  </div>
                  <div className="main-column">
                    {mainBlocks.map(({ block, index }) =>
                      renderBlock(block, index)
                    )}
                  </div>
                </>
              );
            }

            return indexedBlocks.map(({ block, index }) =>
              renderBlock(block, index)
            );
          })()
        ) : (
          blocks.map((block, index) => renderBlock(block, index))
        )}
      </div>
    </main>
  );
}

export default PortfolioCanvas;
