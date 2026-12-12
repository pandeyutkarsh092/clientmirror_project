import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FolderKanban,
  LogOut,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import "./ClientPortal.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function ClientPortal() {
  const navigate = useNavigate();
  const location = useLocation();

  const pendingInvitation =
    location.state?.projectId && location.state?.invitationToken;

  const [client, setClient] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPortal = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [clientResponse, projectsResponse] = await Promise.all([
        fetch(`${API_URL}/api/client/me`, {
          credentials: "include",
        }),
        fetch(`${API_URL}/api/client/projects`, {
          credentials: "include",
        }),
      ]);

      if (clientResponse.status === 401 || projectsResponse.status === 401) {
        navigate("/client/login", {
          state: location.state,
        });
        return;
      }

      const clientData = await clientResponse.json();
      const projectsData = await projectsResponse.json();

      if (!clientResponse.ok || !projectsResponse.ok) {
        throw new Error(
          clientData.message ||
          projectsData.message ||
          "Unable to load your workspace."
        );
      }

      setClient(clientData.client || clientData);
      setProjects(projectsData.projects || []);
    } catch (err) {
      setError(err.message || "Unable to load your workspace.");
    } finally {
      setLoading(false);
    }
  }, [location.state, navigate]);

  useEffect(() => {
    const timer = window.setTimeout(loadPortal, 0);

    return () => window.clearTimeout(timer);
  }, [loadPortal]);

  const handleLogout = async () => {
    try {
      await fetch(`${API_URL}/api/client/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      navigate("/client/login");
    }
  };

  const getProgress = (project) => {
    if (project.status === "Completed") return 100;
    if (project.status === "Planning") return 10;
    if (project.status === "On Hold") return 0;
    return 50;
  };

  const formatDate = (date) => {
    if (!date) return "Not scheduled";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <main className="client-portal-loading">
        <RefreshCw className="portal-spin" size={28} />
        <p>Preparing your workspace...</p>
      </main>
    );
  }

  return (
    <main className="client-portal">
      <aside className="client-portal-sidebar">
        <a href="/" className="portal-brand">
          <span><Sparkles size={20} /></span>
          ClientMirror
        </a>

        <div className="portal-sidebar-label">WORKSPACE</div>

        <div className="portal-nav-item active">
          <FolderKanban size={18} />
          My Projects
        </div>

        <div className="portal-sidebar-bottom">
          <div className="portal-user">
            <div className="portal-avatar">
              {client?.name?.charAt(0)?.toUpperCase() || "C"}
            </div>
            <div>
              <strong>{client?.name || "Client"}</strong>
              <span>Client account</span>
            </div>
          </div>

          <button onClick={handleLogout} className="portal-logout">
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <section className="client-portal-main">
        <header className="portal-topbar">
          <div>
            <span className="portal-eyebrow">YOUR WORKSPACE</span>
            <h1>My Projects</h1>
          </div>

          <button onClick={loadPortal} className="portal-refresh">
            <RefreshCw size={16} />
            Refresh
          </button>
        </header>

        <section className="portal-welcome">
          <div>
            <span>CLIENTMIRROR WORKSPACE</span>
            <h2>Welcome back, {client?.name?.split(" ")[0] || "there"}.</h2>
            <p>Everything happening with your projects, in one clear view.</p>
          </div>
          <div className="portal-welcome-icon">
            <BriefcaseBusiness size={35} />
          </div>
        </section>

        {pendingInvitation && (
          <section className="portal-invitation-banner" role="status">
            <div>
              <span>PROJECT INVITATION READY</span>
              <h2>Accept access to your invited project.</h2>
              <p>
                Complete your invitation to see the project in your workspace.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate("/client/accept-invitation", {
                  state: location.state,
                })
              }
            >
              Review invitation <ArrowUpRight size={16} />
            </button>
          </section>
        )}

        {error && (
          <div className="portal-error" role="alert">
            {error}
            <button onClick={loadPortal}>Try again</button>
          </div>
        )}

        <div className="portal-stats">
          <article>
            <FolderKanban size={20} />
            <span>Total projects</span>
            <strong>{projects.length}</strong>
          </article>

          <article>
            <Clock3 size={20} />
            <span>In progress</span>
            <strong>
              {projects.filter(
                (item) => item.project?.status === "In Progress"
              ).length}
            </strong>
          </article>

          <article>
            <CheckCircle2 size={20} />
            <span>Completed</span>
            <strong>
              {projects.filter(
                (item) => item.project?.status === "Completed"
              ).length}
            </strong>
          </article>
        </div>

        <section className="portal-project-section">
          <div className="portal-section-heading">
            <div>
              <h2>Your projects</h2>
              <p>Track progress and open a project to see its details.</p>
            </div>
            <span>{projects.length} projects</span>
          </div>

          {projects.length === 0 ? (
            <div className="portal-empty">
              <FolderKanban size={35} />
              <h3>No projects yet</h3>
              <p>
                When a freelancer shares a project with you, it will appear here.
              </p>
            </div>
          ) : (
            <div className="portal-project-grid">
              {projects.map((item) => {
                const project = item.project;

                if (!project) return null;

                return (
                  <article className="portal-project-card" key={item.accessId}>
                    <div className="portal-project-card-top">
                      <div className="portal-project-icon">
                        <BriefcaseBusiness size={20} />
                      </div>
                      <span className={`portal-status ${project.status?.toLowerCase().replaceAll(" ", "-")}`}>
                        {project.status}
                      </span>
                    </div>

                    <h3>{project.title}</h3>
                    <p>{project.description || "No project description provided."}</p>

                    <div className="portal-progress-info">
                      <span>Project progress</span>
                      <strong>{getProgress(project)}%</strong>
                    </div>

                    <div className="portal-progress-track">
                      <div
                        style={{ width: `${getProgress(project)}%` }}
                      />
                    </div>

                    <div className="portal-project-date">
                      <CalendarDays size={15} />
                      Due {formatDate(project.dueDate)}
                    </div>

                    <button
                      className="portal-open-project"
                      onClick={() => navigate(`/client/projects/${project._id || project.id}`)}
                    >
                      View project <ArrowUpRight size={17} />
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
