import { useState } from "react";
import {
  Activity,
  FolderPlus,
  Pencil,
  Flag,
  CheckCircle2,
  FileText,
  Trash2,
  RefreshCw,
  X,
  LoaderCircle,
} from "lucide-react";
import "./ActivityFeed.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const activityIcons = {
  PROJECT_CREATED: FolderPlus,
  PROJECT_UPDATED: Pencil,
  MILESTONE_CREATED: Flag,
  MILESTONE_UPDATED: Pencil,
  MILESTONE_COMPLETED: CheckCircle2,
  MILESTONE_DELETED: Trash2,
  DELIVERABLE_CREATED: FileText,
  DELIVERABLE_UPDATED: Pencil,
  DELIVERABLE_REVIEWED: CheckCircle2,
  DELIVERABLE_DELETED: Trash2,
};

function formatDate(date) {
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ActivityFeed({ project }) {
  const [open, setOpen] = useState(false);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadActivities() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${project._id}/activities`,
        { credentials: "include" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load activity.");
      }

      setActivities(data.activities || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function openFeed() {
    setOpen(true);
    void loadActivities();
  }

  return (
    <>
      <button
        type="button"
        className="activity-open-button"
        onClick={openFeed}
      >
        <Activity size={16} />
        Activity
      </button>

      {open && (
        <div className="activity-overlay" onClick={() => setOpen(false)}>
          <section
            className="activity-panel"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="activity-header">
              <div>
                <span className="activity-eyebrow">PROJECT HISTORY</span>
                <h2>Activity feed</h2>
                <p>{project.title}</p>
              </div>

              <button
                type="button"
                className="activity-close"
                onClick={() => setOpen(false)}
                aria-label="Close activity feed"
              >
                <X size={20} />
              </button>
            </header>

            <div className="activity-toolbar">
              <span>{activities.length} recent activities</span>

              <button
                type="button"
                onClick={loadActivities}
                disabled={loading}
                aria-label="Refresh activities"
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>

            {error && <div className="activity-error">{error}</div>}

            {loading ? (
              <div className="activity-empty">
                <LoaderCircle className="activity-spin" size={24} />
                Loading activity...
              </div>
            ) : activities.length === 0 ? (
              <div className="activity-empty">
                <Activity size={34} />
                <h3>No activity yet</h3>
                <p>Project updates will appear here.</p>
              </div>
            ) : (
              <div className="activity-timeline">
                {activities.map((item) => {
                  const Icon = activityIcons[item.type] || Activity;

                  return (
                    <article className="activity-item" key={item._id}>
                      <div className="activity-icon">
                        <Icon size={17} />
                      </div>

                      <div className="activity-content">
                        <p>{item.message}</p>

                        <div className="activity-meta">
                          <span>{item.actorId?.name || "Workspace member"}</span>
                          <span>{formatDate(item.createdAt)}</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
