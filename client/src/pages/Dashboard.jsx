import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  FolderKanban,
  Clock3,
  CheckCircle2,
  CircleHelp,
  LogOut,
  Search,
  X,
  Pencil,
  Trash2,
  CalendarDays,
  UserRound,
  ArrowUpRight,
  Flag,
  ChevronDown,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ActivityFeed from "../components/ActivityFeed";
import DeliverablesPanel from "../components/DeliverablesPanel";
import "./Dashboard.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const emptyForm = {
  title: "",
  description: "",
  clientName: "",
  clientEmail: "",
  dueDate: "",
};

class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function requestJson(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API}${path}`, {
      ...options,
      credentials: "include",
    });
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }

    throw new ApiError(
      "Cannot connect to the server. Check that your backend is running.",
    );
  }

  let data;

  try {
    data = await response.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    throw new ApiError("The server returned an invalid response.", response.status);
  }

  if (!response.ok) {
    throw new ApiError(data?.message || "The request could not be completed.", response.status);
  }

  return data;
}

async function fetchDashboardData() {
  const [userData, projectData] = await Promise.all([
    requestJson("/api/auth/me"),
    requestJson("/api/projects"),
  ]);

  if (!userData?.user || !Array.isArray(projectData?.projects)) {
    throw new ApiError("The server returned incomplete dashboard data.");
  }

  return {
    user: userData.user,
    projects: projectData.projects,
  };
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [milestonesLoading, setMilestonesLoading] = useState(false);
  const [milestoneModal, setMilestoneModal] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);

  const [milestoneForm, setMilestoneForm] = useState({
    title: "",
    description: "",
    dueDate: "",
  });

  const reportApiError = useCallback(
    (requestError) => {
      if (!(requestError instanceof ApiError)) {
        throw requestError;
      }

      if (requestError.status === 401 || requestError.status === 403) {
        navigate("/login", { replace: true });
        return;
      }

      setError(requestError.message);
    },
    [navigate],
  );

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const dashboardData = await fetchDashboardData();
      setUser(dashboardData.user);
      setProjects(dashboardData.projects);
    } catch (requestError) {
      reportApiError(requestError);
    } finally {
      setLoading(false);
    }
  }, [reportApiError]);

  useEffect(() => {
    let active = true;

    fetchDashboardData()
      .then((dashboardData) => {
        if (active) {
          setUser(dashboardData.user);
          setProjects(dashboardData.projects);
        }
      })
      .catch((requestError) => {
        if (active) {
          reportApiError(requestError);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reportApiError]);

  function openCreateModal() {
    setEditingProject(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditModal(project) {
    setEditingProject(project);
    setForm({
      title: project.title || "",
      description: project.description || "",
      clientName: project.clientName || "",
      clientEmail: project.clientEmail || "",
      dueDate: project.dueDate
        ? new Date(project.dueDate).toISOString().slice(0, 10)
        : "",
    });
    setModalOpen(true);
  }

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.title.trim()) {
      setError("Project title is required.");
      return;
    }

    setSaving(true);
    setError("");
    const isEditing = Boolean(editingProject);

    try {
      await requestJson(
        isEditing
          ? `/api/projects/${editingProject._id}`
          : "/api/projects",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            dueDate: form.dueDate || null,
          }),
        },
      );

      setModalOpen(false);
      setForm(emptyForm);
      setEditingProject(null);
      await loadDashboard();
    } catch (requestError) {
      reportApiError(requestError);
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(project, status) {
    try {
      const data = await requestJson(`/api/projects/${project._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      setProjects((currentProjects) =>
        currentProjects.map((item) =>
          item._id === project._id ? data.project : item,
        ),
      );
    } catch (requestError) {
      reportApiError(requestError);
    }
  }

  async function deleteProject(project) {
    const confirmed = window.confirm(
      `Delete "${project.title}"? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      await requestJson(`/api/projects/${project._id}`, {
        method: "DELETE",
      });

      setProjects((currentProjects) =>
        currentProjects.filter((item) => item._id !== project._id),
      );
    } catch (requestError) {
      reportApiError(requestError);
    }
  }

  async function loadMilestones(project) {
    try {
      setSelectedProject(project);
      setMilestonesLoading(true);
      setMilestones([]);

      const response = await fetch(
        `${API}/api/projects/${project._id}/milestones`,
        { credentials: "include" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load milestones.");
      }

      setMilestones(data.milestones || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setMilestonesLoading(false);
    }
  }

  function openMilestoneModal(milestone = null) {
    setEditingMilestone(milestone);

    setMilestoneForm({
      title: milestone?.title || "",
      description: milestone?.description || "",
      dueDate: milestone?.dueDate
        ? new Date(milestone.dueDate).toISOString().slice(0, 10)
        : "",
    });

    setMilestoneModal(true);
  }

  async function saveMilestone(event) {
    event.preventDefault();

    if (!milestoneForm.title.trim()) return;

    try {
      setSaving(true);

      const isEditing = Boolean(editingMilestone);

      const url = isEditing
        ? `${API}/api/projects/${selectedProject._id}/milestones/${editingMilestone._id}`
        : `${API}/api/projects/${selectedProject._id}/milestones`;

      const response = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...milestoneForm,
          dueDate: milestoneForm.dueDate || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save milestone.");
      }

      setMilestoneModal(false);
      await loadMilestones(selectedProject);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateMilestoneStatus(milestone, status) {
    try {
      const response = await fetch(
        `${API}/api/projects/${selectedProject._id}/milestones/${milestone._id}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update milestone.");
      }

      setMilestones((current) =>
        current.map((item) =>
          item._id === milestone._id ? data.milestone : item,
        ),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteMilestone(milestone) {
    if (!window.confirm(`Delete "${milestone.title}"?`)) return;

    try {
      const response = await fetch(
        `${API}/api/projects/${selectedProject._id}/milestones/${milestone._id}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete milestone.");
      }

      setMilestones((current) =>
        current.filter((item) => item._id !== milestone._id),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLogout() {
    try {
      await requestJson("/api/auth/logout", {
        method: "POST",
      });

      navigate("/login", { replace: true });
    } catch (requestError) {
      reportApiError(requestError);
    }
  }

  const filteredProjects = projects.filter((project) =>
    `${project.title} ${project.clientName}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const activeCount = projects.filter(
    (project) => project.status === "In Progress",
  ).length;

  const completedCount = projects.filter(
    (project) => project.status === "Completed",
  ).length;

  const planningCount = projects.filter(
    (project) => project.status === "Planning",
  ).length;

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-orb" />
        <p>Preparing your workspace...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="dashboard-shell">
        <div className="dashboard-error" role="alert">
          <span>{error || "Your workspace could not be loaded."}</span>
          <button type="button" onClick={loadDashboard}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link to="/" className="dashboard-brand">
          <span className="brand-symbol">C</span>
          <span>ClientMirror</span>
        </Link>

        <div className="sidebar-label">WORKSPACE</div>

        <div className="sidebar-link active">
          <FolderKanban size={18} />
          <span>Projects</span>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <CircleHelp size={18} />
            <span>Need help?</span>
          </div>

          <button
            className="sidebar-logout"
            type="button"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <p className="topbar-eyebrow">YOUR WORKSPACE</p>
            <h1>Projects</h1>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div>
              <strong>{user.name || "User"}</strong>
              <span>Freelancer</span>
            </div>
          </div>
        </header>

        <section className="welcome-section">
          <div>
            <p className="welcome-eyebrow">YOUR CONTROL CENTER</p>
            <h2>Welcome back, {user.name?.split(" ")[0] || "there"}.</h2>
            <p>Here&apos;s what&apos;s happening with your projects.</p>
          </div>

          <button
            className="create-project-btn"
            type="button"
            onClick={openCreateModal}
          >
            <Plus size={18} />
            Create project
          </button>
        </section>

        {error && (
          <div className="dashboard-error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")}>
              Dismiss
            </button>
          </div>
        )}

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon purple">
              <FolderKanban size={20} />
            </div>
            <span>Total projects</span>
            <strong>{projects.length}</strong>
            <small>All your projects</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon blue">
              <Clock3 size={20} />
            </div>
            <span>In progress</span>
            <strong>{activeCount}</strong>
            <small>Currently active</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <CheckCircle2 size={20} />
            </div>
            <span>Completed</span>
            <strong>{completedCount}</strong>
            <small>Successfully delivered</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon orange">
              <CalendarDays size={20} />
            </div>
            <span>Planning</span>
            <strong>{planningCount}</strong>
            <small>Getting started</small>
          </div>
        </section>

        <section className="projects-section">
          <div className="projects-heading">
            <div>
              <h2>Your projects</h2>
              <p>Manage your client work in one place.</p>
            </div>

            <label className="project-search">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search projects..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="empty-projects">
              <div className="empty-icon">
                <FolderKanban size={27} />
              </div>
              <h3>{search ? "No matching projects" : "Your workspace is ready"}</h3>
              <p>
                {search
                  ? "Try another search term."
                  : "Create your first project and start sharing progress with clients."}
              </p>
              {!search && (
                <button
                  className="create-project-btn"
                  type="button"
                  onClick={openCreateModal}
                >
                  <Plus size={18} />
                  Create your first project
                </button>
              )}
            </div>
          ) : (
            <div className="project-grid">
              {filteredProjects.map((project) => (
                <article className="project-card" key={project._id}>
                  <div className="project-card-top">
                    <div className="project-card-icon">
                      <FolderKanban size={21} />
                    </div>
                    <span
                      className={`status-badge ${project.status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {project.status}
                    </span>
                  </div>

                  <h3>{project.title}</h3>
                  <p className="project-description">
                    {project.description || "No project description added yet."}
                  </p>

                  <div className="project-meta">
                    <span>
                      <UserRound size={15} />
                      {project.clientName || "No client added"}
                    </span>
                    <span>
                      <CalendarDays size={15} />
                      {project.dueDate
                        ? new Date(project.dueDate).toLocaleDateString()
                        : "No due date"}
                    </span>
                  </div>

                  <button
                    className="timeline-open-btn"
                    onClick={() => loadMilestones(project)}
                  >
                    <Flag size={15} />
                    View project timeline
                    <ArrowUpRight size={15} />
                  </button>

                  <DeliverablesPanel project={project} />
                  <ActivityFeed project={project} />

                  <div className="project-card-footer">
                    <label className="status-select-label">
                      <span>Status</span>
                      <select
                        value={project.status}
                        onChange={(event) =>
                          changeStatus(project, event.target.value)
                        }
                      >
                        <option>Planning</option>
                        <option>In Progress</option>
                        <option>Completed</option>
                        <option>On Hold</option>
                      </select>
                    </label>

                    <div className="project-actions">
                      <button
                        type="button"
                        title="Edit project"
                        aria-label={`Edit ${project.title}`}
                        onClick={() => openEditModal(project)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        title="Delete project"
                        aria-label={`Delete ${project.title}`}
                        className="delete-action"
                        onClick={() => deleteProject(project)}
                      >
                        <Trash2 size={16} />
                      </button>
                      <ArrowUpRight size={17} className="project-arrow" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {selectedProject && (
          <div className="timeline-overlay">
            <section className="timeline-panel">
              <div className="timeline-header">
                <div>
                  <p className="welcome-eyebrow">PROJECT TIMELINE</p>
                  <h2>{selectedProject.title}</h2>
                  <p>Track every important project milestone.</p>
                </div>

                <button
                  className="modal-close"
                  type="button"
                  aria-label="Close project timeline"
                  onClick={() => {
                    setSelectedProject(null);
                    setMilestones([]);
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="timeline-toolbar">
                <div>
                  <strong>{milestones.length} milestones</strong>
                  <span>
                    {" "}
                    ·{" "}
                    {milestones.filter((m) => m.status === "Completed").length}{" "}
                    completed
                  </span>
                </div>

                <button
                  className="create-project-btn"
                  type="button"
                  onClick={() => openMilestoneModal()}
                >
                  <Plus size={17} />
                  Add milestone
                </button>
              </div>

              {milestonesLoading ? (
                <p className="timeline-message">Loading timeline...</p>
              ) : milestones.length === 0 ? (
                <div className="timeline-empty">
                  <Flag size={28} />
                  <h3>No milestones yet</h3>
                  <p>Break this project into smaller steps.</p>
                  <button
                    className="create-project-btn"
                    type="button"
                    onClick={() => openMilestoneModal()}
                  >
                    <Plus size={17} /> Create first milestone
                  </button>
                </div>
              ) : (
                <div className="timeline-list">
                  {milestones.map((milestone, index) => (
                    <article
                      className={`timeline-item ${
                        milestone.status === "Completed" ? "is-complete" : ""
                      }`}
                      key={milestone._id}
                    >
                      <div className="timeline-marker">
                        {milestone.status === "Completed" ? (
                          <CheckCircle2 size={19} />
                        ) : (
                          <span>{String(index + 1).padStart(2, "0")}</span>
                        )}
                      </div>

                      <div className="timeline-content">
                        <div className="timeline-item-heading">
                          <div>
                            <h3>{milestone.title}</h3>
                            <p>
                              {milestone.description ||
                                "No description provided."}
                            </p>
                          </div>

                          <span
                            className={`status-badge ${milestone.status
                              .toLowerCase()
                              .replaceAll(" ", "-")}`}
                          >
                            {milestone.status}
                          </span>
                        </div>

                        <div className="timeline-item-bottom">
                          <span>
                            <CalendarDays size={14} />
                            {milestone.dueDate
                              ? new Date(
                                  milestone.dueDate,
                                ).toLocaleDateString()
                              : "No due date"}
                          </span>

                          <div className="timeline-actions">
                            <select
                              value={milestone.status}
                              onChange={(event) =>
                                updateMilestoneStatus(
                                  milestone,
                                  event.target.value,
                                )
                              }
                              aria-label={`Update status for ${milestone.title}`}
                            >
                              <option>Pending</option>
                              <option>In Progress</option>
                              <option>Completed</option>
                            </select>

                            <button
                              type="button"
                              aria-label={`Edit ${milestone.title}`}
                              onClick={() => openMilestoneModal(milestone)}
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              className="delete-action"
                              aria-label={`Delete ${milestone.title}`}
                              onClick={() => deleteMilestone(milestone)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {modalOpen && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <div
            className="project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
          >
            <div className="modal-heading">
              <div>
                <p>PROJECT DETAILS</p>
                <h2 id="project-modal-title">
                  {editingProject ? "Edit project" : "Create a project"}
                </h2>
              </div>
              <button
                className="modal-close"
                type="button"
                aria-label="Close project form"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Project name *
                <input
                  name="title"
                  value={form.title}
                  onChange={updateForm}
                  placeholder="e.g. Business website redesign"
                  maxLength={100}
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  name="description"
                  value={form.description}
                  onChange={updateForm}
                  placeholder="What is this project about?"
                  rows={3}
                  maxLength={2000}
                />
              </label>

              <div className="modal-two-columns">
                <label>
                  Client name
                  <input
                    name="clientName"
                    value={form.clientName}
                    onChange={updateForm}
                    placeholder="Client name"
                    maxLength={100}
                  />
                </label>

                <label>
                  Client email
                  <input
                    type="email"
                    name="clientEmail"
                    value={form.clientEmail}
                    onChange={updateForm}
                    placeholder="client@example.com"
                  />
                </label>
              </div>

              <label>
                Due date
                <input
                  type="date"
                  name="dueDate"
                  value={form.dueDate}
                  onChange={updateForm}
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button className="save-project-btn" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingProject
                      ? "Save changes"
                      : "Create project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {milestoneModal && (
        <div className="modal-overlay">
          <div
            className="project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="milestone-modal-title"
          >
            <div className="modal-heading">
              <div>
                <p>MILESTONE DETAILS</p>
                <h2 id="milestone-modal-title">
                  {editingMilestone ? "Edit milestone" : "Add milestone"}
                </h2>
              </div>

              <button
                className="modal-close"
                type="button"
                aria-label="Close milestone form"
                onClick={() => setMilestoneModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveMilestone}>
              <label>
                Milestone title *
                <input
                  value={milestoneForm.title}
                  onChange={(event) =>
                    setMilestoneForm((currentForm) => ({
                      ...currentForm,
                      title: event.target.value,
                    }))
                  }
                  placeholder="e.g. Complete homepage design"
                  required
                  maxLength={120}
                />
              </label>

              <label>
                Description
                <textarea
                  rows={3}
                  value={milestoneForm.description}
                  onChange={(event) =>
                    setMilestoneForm((currentForm) => ({
                      ...currentForm,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Describe this milestone..."
                  maxLength={1500}
                />
              </label>

              <label>
                Due date
                <input
                  type="date"
                  value={milestoneForm.dueDate}
                  onChange={(event) =>
                    setMilestoneForm((currentForm) => ({
                      ...currentForm,
                      dueDate: event.target.value,
                    }))
                  }
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setMilestoneModal(false)}
                >
                  Cancel
                </button>

                <button className="save-project-btn" disabled={saving}>
                  {saving ? "Saving..." : "Save milestone"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
