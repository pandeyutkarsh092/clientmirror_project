import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import "./AcceptInvitation.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function AcceptInvitation() {
  const location = useLocation();
  const navigate = useNavigate();

  const projectId = location.state?.projectId;
  const invitationToken = location.state?.invitationToken;
  const hasInvitation = Boolean(projectId && invitationToken);

  const [authStatus, setAuthStatus] = useState(
    hasInvitation ? "checking" : "invalid"
  );
  const [submissionStatus, setSubmissionStatus] = useState("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!hasInvitation) return;

    let active = true;

    const checkAuthentication = async () => {
      try {
        const response = await fetch(`${API_URL}/api/client/me`, {
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        });

        if (response.status === 401) {
          navigate("/client/login", {
            replace: true,
            state: location.state,
          });
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to verify your client session.");
        }

        if (active) {
          setAuthStatus("authenticated");
        }
      } catch (error) {
        if (active) {
          setAuthStatus("error");
          setMessage(error.message || "Unable to verify your client session.");
        }
      }
    };

    checkAuthentication();

    return () => {
      active = false;
    };
  }, [hasInvitation, location.state, navigate]);

  useEffect(() => {
    if (submissionStatus !== "success") return;

    const timer = window.setTimeout(() => {
      navigate("/client/dashboard", {
        replace: true,
        state: null,
      });
    }, 900);

    return () => window.clearTimeout(timer);
  }, [navigate, submissionStatus]);

  const handleAccept = async () => {
    setSubmissionStatus("submitting");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${projectId}/invitations/accept`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ token: invitationToken }),
        }
      );

      if (response.status === 401) {
        navigate("/client/login", {
          replace: true,
          state: location.state,
        });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "This invitation could not be accepted."
        );
      }

      setSubmissionStatus("success");
      setMessage(data.message || "Invitation accepted successfully.");
    } catch (error) {
      setSubmissionStatus("error");
      setMessage(
        error.message || "This invitation could not be accepted."
      );
    }
  };

  if (!hasInvitation) {
    return (
      <main className="accept-invitation-page">
        <section className="accept-invitation-card">
          <div className="accept-invitation-brand">
            <Sparkles size={20} />
            ClientMirror
          </div>
          <div className="accept-invitation-icon error">
            <XCircle size={34} />
          </div>
          <h1>Invitation unavailable</h1>
          <p>
            This invitation link is incomplete. Return to sign in or open the
            original invitation link shared by your freelancer.
          </p>
          <Link to="/client/login" className="accept-invitation-button">
            <ArrowLeft size={16} />
            Return to sign in
          </Link>
        </section>
      </main>
    );
  }

  if (authStatus === "checking") {
    return (
      <main className="accept-invitation-page">
        <section className="accept-invitation-card">
          <LoaderCircle className="accept-invitation-spin" size={34} />
          <h1>Checking your invitation</h1>
          <p>Verifying your client session...</p>
        </section>
      </main>
    );
  }

  if (authStatus === "error") {
    return (
      <main className="accept-invitation-page">
        <section className="accept-invitation-card">
          <div className="accept-invitation-icon error">
            <XCircle size={34} />
          </div>
          <h1>Could not verify your session</h1>
          <p>{message}</p>
          <Link to="/client/login" className="accept-invitation-button">
            <ArrowLeft size={16} />
            Return to sign in
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="accept-invitation-page">
      <section className="accept-invitation-card">
        <div className="accept-invitation-brand">
          <Sparkles size={20} />
          ClientMirror
        </div>

        {submissionStatus === "success" ? (
          <>
            <div className="accept-invitation-icon success">
              <CheckCircle2 size={34} />
            </div>
            <h1>Invitation accepted</h1>
            <p>{message}</p>
            <span className="accept-invitation-wait">
              Opening your project dashboard...
            </span>
          </>
        ) : (
          <>
            <div className="accept-invitation-icon">
              <ShieldCheck size={34} />
            </div>
            <span className="accept-invitation-eyebrow">
              PRIVATE PROJECT INVITATION
            </span>
            <h1>Accept your project invitation</h1>
            <p>
              Accepting gives your verified client account access to this
              project, including its milestones, deliverables, and activity.
            </p>

            {submissionStatus === "error" && (
              <div className="accept-invitation-error" role="alert">
                {message}
              </div>
            )}

            <button
              type="button"
              className="accept-invitation-button"
              onClick={handleAccept}
              disabled={submissionStatus === "submitting"}
            >
              {submissionStatus === "submitting" ? (
                <>
                  <LoaderCircle
                    className="accept-invitation-spin"
                    size={17}
                  />
                  Accepting invitation...
                </>
              ) : (
                <>
                  <ShieldCheck size={17} />
                  Accept invitation
                </>
              )}
            </button>

            <Link
              to="/client/dashboard"
              className="accept-invitation-secondary"
            >
              Not now
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
