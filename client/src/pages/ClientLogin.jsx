import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, LockKeyhole, Mail, Sparkles } from "lucide-react";
import "./ClientLogin.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function ClientLogin() {
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/client/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to sign in.");
      }

      navigate("/client/dashboard", {
        state: location.state,
      });
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="client-auth-page">
      <Link to="/" className="client-auth-back">
        <ArrowLeft size={17} />
        Back to ClientMirror
      </Link>

      <section className="client-auth-card">
        <Link to="/" className="client-auth-brand">
          <span className="client-auth-brand-icon">
            <Sparkles size={20} />
          </span>
          <span>ClientMirror</span>
        </Link>

        <div className="client-auth-heading">
          <span className="client-auth-eyebrow">CLIENT WORKSPACE</span>
          <h1>Welcome back.</h1>
          <p>Sign in to see your project progress and updates.</p>
        </div>

        {error && (
          <div className="client-auth-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="client-auth-form">
          <label htmlFor="client-email">Email address</label>
          <div className="client-auth-input-wrap">
            <Mail size={18} />
            <input
              id="client-email"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          <label htmlFor="client-password">Password</label>
          <div className="client-auth-input-wrap">
            <LockKeyhole size={18} />
            <input
              id="client-password"
              type="password"
              name="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            className="client-auth-submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in to your workspace"}
          </button>
        </form>

        <p className="client-auth-footer">
          Your freelancer invited you?
          <span> Registration is available through your invitation link.</span>
        </p>
      </section>

      <p className="client-auth-bottom">
        One workspace. Clear progress. Happier clients.
      </p>
    </main>
  );
}
