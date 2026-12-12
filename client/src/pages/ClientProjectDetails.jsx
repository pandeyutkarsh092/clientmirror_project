import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Activity as ActivityIcon,
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Clock3,
  ExternalLink,
  FileText,
  LoaderCircle,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import "./ClientProjectDetails.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

function formatDate(date) {
  if (!date) return "Not set";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Not set";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusClass(status = "") {
  return status.toLowerCase().replaceAll(" ", "-");
}

function getProgress(milestones) {
  if (!milestones.length) return 0;

  const completed = milestones.filter(
    (milestone) => milestone.status === "Completed"
  ).length;

  return Math.round((completed / milestones.length) * 100);
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="client-detail-empty">
      <div className="client-detail-empty-icon">
        <Icon size={22} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

export default function ClientProjectDetails() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [activities, setActivities] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({});
  const [submittingId, setSubmittingId] = useState(null);
  const [reviewMessage, setReviewMessage] = useState("");

  const loadProject = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const endpoints = [
          `/api/client/projects/${projectId}`,
          `/api/client/projects/${projectId}/milestones`,
          `/api/client/projects/${projectId}/deliverables`,
          `/api/client/projects/${projectId}/activities`,
        ];

        const responses = await Promise.all(
          endpoints.map((endpoint) =>
            fetch(`${API_URL}${endpoint}`, {
              method: "GET",
              credentials: "include",
              headers: {
                Accept: "application/json",
              },
            })
          )
        );

        if (responses.some((response) => response.status === 401)) {
          navigate("/client/login", { replace: true });
          return;
        }

        if (responses.some((response) => response.status === 404)) {
          setError(
            "This project is unavailable or you no longer have access to it."
          );
          return;
        }

        if (responses.some((response) => !response.ok)) {
          throw new Error("Unable to load all project information.");
        }

        const [
          projectData,
          milestoneData,
          deliverableData,
          activityData,
        ] = await Promise.all(
          responses.map((response) => response.json())
        );

        setProject(projectData.project);
        setMilestones(milestoneData.milestones || []);
        setDeliverables(deliverableData.deliverables || []);
        setActivities(activityData.activities || []);
      } catch (err) {
        setError(
          err.message || "Something went wrong while loading this project."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [projectId, navigate]
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!cancelled) {
        await loadProject();
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [loadProject]);

  const handleFeedbackChange = (deliverableId, value) => {
    setFeedback((current) => ({
      ...current,
      [deliverableId]: value,
    }));
  };

  const handleReview = async (deliverableId, status) => {
    setSubmittingId(deliverableId);
    setReviewMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/client/projects/${projectId}/deliverables/${deliverableId}/review`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            status,
            feedback: feedback[deliverableId] || "",
          }),
        }
      );

      if (response.status === 401) {
        navigate("/client/login", { replace: true });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not submit your review.");
      }

      setDeliverables((current) =>
        current.map((item) =>
          item._id === deliverableId || item.id === deliverableId
            ? { ...item, ...data.deliverable }
            : item
        )
      );

      setFeedback((current) => ({
        ...current,
        [deliverableId]: "",
      }));

      setReviewMessage(data.message || "Review submitted successfully.");

      await loadProject(true);
    } catch (err) {
      setReviewMessage(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return (
      <main className="client-detail-page">
        <div className="client-detail-state">
          <LoaderCircle className="spin" size={30} />
          <p>Loading your project...</p>
        </div>
      </main>
    );
  }

  if (error || !project) {
    return (
      <main className="client-detail-page">
        <div className="client-detail-error">
          <AlertCircle size={30} />
          <h2>Project unavailable</h2>
          <p>{error || "We couldn't find this project."}</p>
          <button
            className="client-detail-primary-btn"
            onClick={() => navigate("/client/dashboard")}
          >
            <ArrowLeft size={16} />
            Back to projects
          </button>
        </div>
      </main>
    );
  }

  const progress = getProgress(milestones);

  return (
    <main className="client-detail-page">
      <div className="client-detail-container">
        <header className="client-detail-header">
          <button
            className="client-detail-back-btn"
            onClick={() => navigate("/client/dashboard")}
          >
            <ArrowLeft size={17} />
            Back to projects
          </button>

          <button
            className="client-detail-refresh-btn"
            onClick={() => loadProject(true)}
            disabled={refreshing}
            aria-label="Refresh project"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "spin" : ""}
            />
            Refresh
          </button>
        </header>

        <section className="client-detail-hero">
          <div className="client-detail-eyebrow">
            <ShieldCheck size={15} />
            PRIVATE CLIENT WORKSPACE
          </div>

          <div className="client-detail-title-row">
            <div>
              <h1>{project.title}</h1>
              <p>
                {project.description ||
                  "Your project updates and deliverables in one place."}
              </p>
            </div>

            <span
              className={`client-detail-status ${getStatusClass(project.status)}`}
            >
              {project.status}
            </span>
          </div>

          <div className="client-detail-meta">
            <div>
              <CalendarDays size={16} />
              <span>Started: {formatDate(project.startDate)}</span>
            </div>

            <div>
              <Clock3 size={16} />
              <span>Due: {formatDate(project.dueDate)}</span>
            </div>
          </div>
        </section>

        <section className="client-detail-progress-card">
          <div className="client-detail-section-heading">
            <div>
              <span className="client-detail-label">PROJECT PROGRESS</span>
              <h2>Milestone completion</h2>
            </div>

            <strong>{progress}%</strong>
          </div>

          <div
            className="client-detail-progress-track"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Milestone completion"
          >
            <div
              className="client-detail-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p>
            {milestones.filter((item) => item.status === "Completed").length}
            {" of "}
            {milestones.length} milestones completed
          </p>
        </section>

        <section className="client-detail-section">
          <div className="client-detail-section-heading">
            <div>
              <span className="client-detail-label">PROJECT ROADMAP</span>
              <h2>Milestones</h2>
            </div>
            <span className="client-detail-count">
              {milestones.length} total
            </span>
          </div>

          {milestones.length === 0 ? (
            <EmptyState
              icon={CircleDot}
              title="No milestones yet"
              description="Project milestones will appear here when your freelancer adds them."
            />
          ) : (
            <div className="client-detail-milestones">
              {milestones.map((milestone) => (
                <article
                  className="client-detail-milestone"
                  key={milestone._id || milestone.id}
                >
                  <div className="client-detail-milestone-marker">
                    {milestone.status === "Completed" ? (
                      <CheckCircle2 size={19} />
                    ) : (
                      <CircleDot size={19} />
                    )}
                  </div>

                  <div className="client-detail-milestone-content">
                    <div className="client-detail-milestone-title">
                      <h3>{milestone.title}</h3>
                      <span
                        className={`client-detail-status ${getStatusClass(milestone.status)}`}
                      >
                        {milestone.status}
                      </span>
                    </div>

                    {milestone.description && (
                      <p>{milestone.description}</p>
                    )}

                    <span className="client-detail-muted">
                      Due: {formatDate(milestone.dueDate)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="client-detail-section">
          <div className="client-detail-section-heading">
            <div>
              <span className="client-detail-label">SHARED WORK</span>
              <h2>Deliverables</h2>
            </div>
            <span className="client-detail-count">
              {deliverables.length} total
            </span>
          </div>

          {reviewMessage && (
            <div className="client-detail-review-message" role="status">
              {reviewMessage}
            </div>
          )}

          {deliverables.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No deliverables shared"
              description="Files and project work shared by your freelancer will appear here."
            />
          ) : (
            <div className="client-detail-deliverables">
              {deliverables.map((deliverable) => {
                const deliverableId =
                  deliverable._id || deliverable.id;
                const fileUrl = deliverable.fileAvailable
                  ? `${API_URL}/api/client/projects/${projectId}/deliverables/${deliverableId}/file`
                  : null;
                const isSubmitting = submittingId === deliverableId;

                return (
                  <article
                    className="client-detail-deliverable"
                    key={deliverableId}
                  >
                    <div className="client-detail-deliverable-top">
                      <div className="client-detail-file-icon">
                        <FileText size={21} />
                      </div>

                      <span
                        className={`client-detail-status ${getStatusClass(deliverable.status)}`}
                      >
                        {deliverable.status}
                      </span>
                    </div>

                    <h3>{deliverable.title}</h3>

                    {deliverable.description && (
                      <p>{deliverable.description}</p>
                    )}

                    <div className="client-detail-deliverable-meta">
                      <span>Version {deliverable.version || 1}</span>
                      <span>
                        Updated {formatDate(deliverable.updatedAt)}
                      </span>
                    </div>

                    {fileUrl && (
                      <a
                        className="client-detail-file-link"
                        href={fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open shared file
                        <ExternalLink size={15} />
                      </a>
                    )}

                    {deliverable.feedback && (
                      <div className="client-detail-existing-feedback">
                        <MessageSquare size={15} />
                        <span>{deliverable.feedback}</span>
                      </div>
                    )}

                    <div className="client-detail-review-form">
                      <label htmlFor={`feedback-${deliverableId}`}>
                        Your feedback
                      </label>

                      <textarea
                        id={`feedback-${deliverableId}`}
                        value={feedback[deliverableId] || ""}
                        onChange={(event) =>
                          handleFeedbackChange(
                            deliverableId,
                            event.target.value
                          )
                        }
                        maxLength={2000}
                        placeholder="Share your feedback with your freelancer..."
                        rows={3}
                      />

                      <div className="client-detail-character-count">
                        {(feedback[deliverableId] || "").length}/2000
                      </div>

                      <div className="client-detail-review-actions">
                        <button
                          className="client-detail-approve-btn"
                          onClick={() =>
                            handleReview(deliverableId, "Approved")
                          }
                          disabled={isSubmitting || Boolean(submittingId)}
                        >
                          {isSubmitting ? (
                            <LoaderCircle className="spin" size={16} />
                          ) : (
                            <CheckCircle2 size={16} />
                          )}
                          Approve
                        </button>

                        <button
                          className="client-detail-changes-btn"
                          onClick={() =>
                            handleReview(
                              deliverableId,
                              "Changes Requested"
                            )
                          }
                          disabled={isSubmitting || Boolean(submittingId)}
                        >
                          <MessageSquare size={16} />
                          Request changes
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="client-detail-section">
          <div className="client-detail-section-heading">
            <div>
              <span className="client-detail-label">LATEST UPDATES</span>
              <h2>Project activity</h2>
            </div>
            <span className="client-detail-count">
              {activities.length} updates
            </span>
          </div>

          {activities.length === 0 ? (
            <EmptyState
              icon={ActivityIcon}
              title="No activity yet"
              description="Project updates and important changes will appear here."
            />
          ) : (
            <div className="client-detail-activities">
              {activities.map((activity, index) => (
                <article
                  className="client-detail-activity"
                  key={`${activity.type}-${activity.createdAt}-${index}`}
                >
                  <div className="client-detail-activity-icon">
                    <ActivityIcon size={16} />
                  </div>

                  <div>
                    <p>{activity.message}</p>
                    <span>
                      {activity.actor || "Workspace member"} ·{" "}
                      {formatDate(activity.createdAt)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="client-detail-footer">
          <ShieldCheck size={16} />
          This is your private project workspace.
        </footer>
      </div>
    </main>
  );
}
