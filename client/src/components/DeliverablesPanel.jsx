import { useState } from "react";
import {
  Plus,
  X,
  FileText,
  ExternalLink,
  Pencil,
  Trash2,
  CheckCircle2,
  MessageSquare,
  LoaderCircle,
} from "lucide-react";
import "./DeliverablesPanel.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const emptyForm = {
  title: "",
  description: "",
  fileUrl: "",
};

function DeliverablesPanel({ project }) {
  const [isOpen, setIsOpen] = useState(false);
  const [deliverables, setDeliverables] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  async function loadDeliverables() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${project._id}/deliverables`,
        { credentials: "include" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load deliverables.");
      }

      setDeliverables(data.deliverables || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function openPanel() {
    setIsOpen(true);
    void loadDeliverables();
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
    setError("");
  }

  function openEditForm(item) {
    setEditingId(item._id);
    setForm({
      title: item.title || "",
      description: item.description || "",
      fileUrl: item.fileUrl || "",
    });
    setFormOpen(true);
    setError("");
  }

  async function saveDeliverable(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const isEditing = Boolean(editingId);
      const url = isEditing
        ? `${API_URL}/api/projects/${project._id}/deliverables/${editingId}`
        : `${API_URL}/api/projects/${project._id}/deliverables`;

      const response = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save deliverable.");
      }

      setFormOpen(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadDeliverables();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function updateReviewStatus(item, status) {
    const feedback =
      status === "Approved"
        ? "Marked as approved during freelancer-side testing."
        : "Changes requested during freelancer-side testing.";

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/api/projects/${project._id}/deliverables/${item._id}/review`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, feedback }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update status.");
      }

      await loadDeliverables();
    } catch (err) {
      setError(err.message || "Could not update status.");
    }
  }

  async function deleteDeliverable(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this deliverable?",
    );

    if (!confirmed) return;

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/api/projects/${project._id}/deliverables/${id}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete deliverable.");
      }

      await loadDeliverables();
    } catch (err) {
      setError(err.message || "Could not delete deliverable.");
    }
  }

  function closePanel() {
    setIsOpen(false);
    setFormOpen(false);
    setError("");
  }

  return (
    <>
      <button
        type="button"
        className="deliverables-open-button"
        onClick={openPanel}
      >
        <FileText size={16} />
        Deliverables
        <span>{deliverables.length}</span>
      </button>

      {isOpen && (
        <div className="deliverables-overlay" onClick={closePanel}>
          <section
            className="deliverables-panel"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="deliverables-header">
              <div>
                <span className="deliverables-eyebrow">PROJECT FILES</span>
                <h2>Deliverables</h2>
                <p>{project.title}</p>
              </div>

              <button
                type="button"
                className="deliverables-close"
                onClick={closePanel}
                aria-label="Close deliverables"
              >
                <X size={20} />
              </button>
            </header>

            <div className="deliverables-toolbar">
              <div>
                <strong>{deliverables.length}</strong>
                <span> items shared</span>
              </div>

              <button
                type="button"
                className="deliverables-add-button"
                onClick={openCreateForm}
              >
                <Plus size={16} />
                Add deliverable
              </button>
            </div>

            {error && <div className="deliverables-error">{error}</div>}

            {loading ? (
              <div className="deliverables-loading">
                <LoaderCircle className="spin" size={22} />
                Loading deliverables...
              </div>
            ) : deliverables.length === 0 ? (
              <div className="deliverables-empty">
                <FileText size={34} />
                <h3>No deliverables yet</h3>
                <p>
                  Add a design, document, preview link, or other project item.
                </p>
                <button type="button" onClick={openCreateForm}>
                  <Plus size={16} /> Add your first deliverable
                </button>
              </div>
            ) : (
              <div className="deliverables-list">
                {deliverables.map((item) => (
                  <article className="deliverable-card" key={item._id}>
                    <div className="deliverable-card-top">
                      <div className="deliverable-file-icon">
                        <FileText size={19} />
                      </div>

                      <div className="deliverable-info">
                        <h3>{item.title}</h3>
                        <p>{item.description || "No description provided."}</p>
                      </div>

                      <span
                        className={`deliverable-status ${item.status
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {item.status}
                      </span>
                    </div>

                    {item.fileUrl && (
                      <a
                        className="deliverable-link"
                        href={item.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open deliverable <ExternalLink size={14} />
                      </a>
                    )}

                    {item.feedback && (
                      <div className="deliverable-feedback">
                        <MessageSquare size={15} />
                        <span>{item.feedback}</span>
                      </div>
                    )}

                    <div className="deliverable-actions">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                      >
                        <Pencil size={14} /> Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteDeliverable(item._id)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>

                      <div className="deliverable-review-actions">
                        <button
                          type="button"
                          onClick={() => updateReviewStatus(item, "Approved")}
                        >
                          <CheckCircle2 size={14} /> Approve (test)
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateReviewStatus(item, "Changes Requested")
                          }
                        >
                          Request changes (test)
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {formOpen && (
              <div
                className="deliverable-form-overlay"
                onClick={() => setFormOpen(false)}
              >
                <form
                  className="deliverable-form"
                  onSubmit={saveDeliverable}
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="deliverable-form-heading">
                    <div>
                      <span className="deliverables-eyebrow">
                        PROJECT DELIVERABLE
                      </span>
                      <h3>
                        {editingId ? "Edit deliverable" : "Add deliverable"}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setFormOpen(false)}
                      aria-label="Close form"
                    >
                      <X size={19} />
                    </button>
                  </div>

                  <label>
                    Title
                    <input
                      value={form.title}
                      onChange={(event) =>
                        setForm({ ...form, title: event.target.value })
                      }
                      placeholder="e.g. Homepage design"
                      maxLength={120}
                      required
                    />
                  </label>

                  <label>
                    Description
                    <textarea
                      value={form.description}
                      onChange={(event) =>
                        setForm({ ...form, description: event.target.value })
                      }
                      placeholder="Briefly describe this deliverable..."
                      maxLength={1500}
                      rows={3}
                    />
                  </label>

                  <label>
                    Link
                    <input
                      type="url"
                      value={form.fileUrl}
                      onChange={(event) =>
                        setForm({ ...form, fileUrl: event.target.value })
                      }
                      placeholder="https://example.com/preview"
                    />
                  </label>

                  <p className="deliverable-form-note">
                    For now, add a shareable preview link. Secure file uploads
                    will be added separately.
                  </p>

                  {error && <div className="deliverables-error">{error}</div>}

                  <div className="deliverable-form-actions">
                    <button
                      type="button"
                      className="deliverable-cancel"
                      onClick={() => setFormOpen(false)}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="deliverables-add-button"
                      disabled={saving}
                    >
                      {saving
                        ? "Saving..."
                        : editingId
                          ? "Save changes"
                          : "Add deliverable"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}

export default DeliverablesPanel;
