import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle, LoaderCircle, Sparkles } from "lucide-react";
import "./VerifyEmail.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const projectId = searchParams.get("projectId");
  const invitationToken = searchParams.get("invitationToken");

  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Verifying your email address...");
  const verificationRequestRef = useRef(null);

  useEffect(() => {
    let active = true;

    const verifyEmail = async () => {
      if (!token) {
        setStatus("error");
        setMessage("The verification link is missing its token.");
        return;
      }

      try {
        if (
          !verificationRequestRef.current ||
          verificationRequestRef.current.token !== token
        ) {
          verificationRequestRef.current = {
            token,
            promise: (async () => {
              const response = await fetch(
                `${API_URL}/api/client/verify-email`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({ token }),
                }
              );

              const data = await response.json();

              if (!response.ok) {
                throw new Error(
                  data.message || "Email verification failed."
                );
              }

              return data;
            })(),
          };
        }

        const data = await verificationRequestRef.current.promise;

        if (active) {
          setStatus("success");
          setMessage(data.message || "Your email has been verified successfully.");
        }
      } catch (error) {
        if (active) {
          setStatus("error");
          setMessage(error.message || "Unable to verify your email.");
        }
      }
    };

    verifyEmail();

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <main className="verify-email-page">
      <section className="verify-email-card">
        <div className="verify-email-brand">
          <Sparkles size={20} />
          ClientMirror
        </div>

        <div className={`verify-email-icon ${status}`}>
          {status === "loading" && <LoaderCircle size={34} />}
          {status === "success" && <CheckCircle2 size={34} />}
          {status === "error" && <XCircle size={34} />}
        </div>

        <h1>
          {status === "loading" && "Verifying your email"}
          {status === "success" && "You're verified!"}
          {status === "error" && "Verification unsuccessful"}
        </h1>

        <p>{message}</p>

        {status === "success" && (
          <Link
            to="/client/login"
            state={
              projectId && invitationToken
                ? { projectId, invitationToken }
                : undefined
            }
            className="verify-email-button"
          >
            Continue to sign in
          </Link>
        )}

        {status === "error" && (
          <Link to="/" className="verify-email-button">
            Return to ClientMirror
          </Link>
        )}

        {status === "loading" && (
          <span className="verify-email-wait">Please wait...</span>
        )}
      </section>
    </main>
  );
}
