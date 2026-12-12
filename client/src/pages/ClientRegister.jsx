import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, LockKeyhole, Mail, UserRound, Sparkles } from "lucide-react";
import "./ClientRegister.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function ClientRegister() {
  const { token } = useParams();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verificationUrl, setVerificationUrl] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/client/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          invitationToken: token,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      setVerificationUrl(data.verificationUrl || "");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <main className="client-register-page">
        <section className="client-register-card">
          <h1>Invitation link missing</h1>
          <p>Please open the invitation link shared by your freelancer.</p>
          <Link to="/" className="client-register-link">
            Back to ClientMirror
          </Link>
        </section>
      </main>
    );
  }

  if (verificationUrl) {
    return (
      <main className="client-register-page">
        <section className="client-register-card">
          <div className="client-register-brand">
            <Sparkles size={20} /> ClientMirror
          </div>
          <div className="client-register-success">
            <h1>Account created!</h1>
            <p>
              Your account has been created. Verify your email before signing
              in.
            </p>

            {verificationUrl && (
              <a
                href={verificationUrl}
                className="client-register-submit"
              >
                Continue to email verification
              </a>
            )}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="client-register-page">
      <Link to="/" className="client-register-back">
        <ArrowLeft size={17} /> Back to ClientMirror
      </Link>

      <section className="client-register-card">
        <div className="client-register-brand">
          <Sparkles size={20} /> ClientMirror
        </div>

        <span className="client-register-eyebrow">INVITED CLIENT</span>
        <h1>Create your account.</h1>
        <p className="client-register-description">
          Join your project workspace to follow progress and review deliverables.
        </p>

        {error && (
          <div className="client-register-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="client-register-form">
          <label htmlFor="client-name">Full name</label>
          <div className="client-register-input">
            <UserRound size={18} />
            <input
              id="client-name"
              name="name"
              type="text"
              placeholder="Your name"
              value={form.name}
              onChange={handleChange}
              autoComplete="name"
              maxLength={100}
              required
            />
          </div>

          <label htmlFor="client-register-email">Email address</label>
          <div className="client-register-input">
            <Mail size={18} />
            <input
              id="client-register-email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          <label htmlFor="client-register-password">Password</label>
          <div className="client-register-input">
            <LockKeyhole size={18} />
            <input
              id="client-register-password"
              name="password"
              type="password"
              placeholder="At least 8 characters"
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>

          <button
            type="submit"
            className="client-register-submit"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create client account"}
          </button>
        </form>

        <p className="client-register-footer">
          Already registered? <Link to="/client/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
