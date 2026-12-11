import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Layers3, ShieldCheck } from "lucide-react";
import "./AuthPage.css";

const API = import.meta.env.VITE_API_URL;

export default function AuthPage({ mode = "login" }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API}/api/auth/${isRegister ? "register" : "login"}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(form),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      navigate("/dashboard");
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Cannot connect to the server. Check that your backend is running."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-background-glow" />

      <div className="auth-container">
        <Link to="/" className="auth-brand">
          <span className="auth-brand-icon">
            <Layers3 size={21} />
          </span>
          CLIENT<span>MIRROR</span>
        </Link>

        <section className="auth-card">
          <div className="auth-heading">
            <span className="auth-label">
              {isRegister ? "START YOUR WORKSPACE" : "WELCOME BACK"}
            </span>

            <h1>
              {isRegister ? "Create your account." : "Good to see you again."}
            </h1>

            <p>
              {isRegister
                ? "Start bringing your projects and clients together."
                : "Log in to continue managing your projects."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {isRegister && (
              <div className="auth-field">
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Your name"
                  value={form.name}
                  onChange={handleChange}
                  maxLength={60}
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={handleChange}
                minLength={8}
                autoComplete={
                  isRegister ? "new-password" : "current-password"
                }
                required
              />
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : isRegister
                  ? "Create account"
                  : "Log in"}

              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="auth-switch">
            {isRegister ? "Already have an account?" : "New to ClientMirror?"}

            <Link to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Log in" : "Create an account"}
            </Link>
          </div>

          <div className="auth-security">
            <ShieldCheck size={16} />
            Your account is protected with secure authentication.
          </div>
        </section>

        <Link to="/" className="auth-back">
          ← Back to ClientMirror
        </Link>
      </div>
    </main>
  );
}