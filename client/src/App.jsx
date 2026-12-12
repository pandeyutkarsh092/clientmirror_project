import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleHelp,
  Clock3,
  FileText,
  Layers3,
  MessageSquare,
  MoreHorizontal,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { Link, Navigate, Route, Routes } from "react-router-dom";

import HeroScene from "./components/HeroScene";
import AcceptInvitation from "./pages/AcceptInvitation";
import AuthPage from "./pages/AuthPage";
import ClientLogin from "./pages/ClientLogin";
import ClientPortal from "./pages/ClientPortal";
import ClientProjectDetails from "./pages/ClientProjectDetails";
import ClientRegister from "./pages/ClientRegister";
import Dashboard from "./pages/Dashboard";
import VerifyEmail from "./pages/VerifyEmail";
import "./index.css";

const CURRENT_YEAR = new Date().getFullYear();

const features = [
  {
    icon: Layers3,
    number: "01",
    title: "Project clarity",
    description:
      "Keep projects, milestones, deadlines and important updates together in one organised workspace.",
    tag: "Stay organised",
  },
  {
    icon: MessageSquare,
    number: "02",
    title: "Better feedback",
    description:
      "Let clients review deliverables, leave comments and request changes without scattered conversations.",
    tag: "Work together",
  },
  {
    icon: ShieldCheck,
    number: "03",
    title: "Private client portals",
    description:
      "Give every client a secure, focused view of their own project and its progress.",
    tag: "Share confidently",
  },
  {
    icon: Zap,
    number: "04",
    title: "Faster approvals",
    description:
      "Make it simple for clients to review work, approve deliverables and keep projects moving.",
    tag: "Move forward",
  },
];

const steps = [
  {
    number: "01",
    icon: Plus,
    title: "Create a project",
    description:
      "Set up your workspace, add project details and invite your client.",
  },
  {
    number: "02",
    icon: FileText,
    title: "Share your progress",
    description:
      "Add milestones, upload deliverables and keep clients informed.",
  },
  {
    number: "03",
    icon: CheckCircle2,
    title: "Get client approval",
    description:
      "Collect feedback, manage revisions and move towards completion.",
  },
];

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="ClientMirror home">
      <span className="brand-icon">
        <Layers3 size={21} strokeWidth={2.2} />
      </span>
      <span className="brand-name">
        CLIENT<span>MIRROR</span>
      </span>
    </Link>
  );
}

function Navbar() {
  return (
    <header className="navbar-wrap">
      <nav className="navbar">
        <Brand />

        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#pricing">Why ClientMirror</a>
        </div>

        <div className="nav-actions">
          <a href="/login" className="login-link">
            Log in
          </a>
          <a href="/register" className="nav-button">
            Get started <ArrowUpRight size={16} />
          </a>
        </div>
      </nav>
    </header>
  );
}

function ProductPreview() {
  return (
    <div className="product-preview">
      <div className="preview-topbar">
        <div className="preview-brand">
          <span className="preview-brand-icon">
            <Layers3 size={13} />
          </span>
          <span>clientmirror</span>
        </div>

        <div className="preview-topbar-right">
          <span className="preview-live-dot" />
          <span>Workspace preview</span>
          <MoreHorizontal size={18} />
        </div>
      </div>

      <div className="preview-body">
        <aside className="preview-sidebar">
          <span className="preview-side-label">WORKSPACE</span>
          <div className="preview-side-item active">
            <Layers3 size={14} />
            <span>Projects</span>
          </div>
          <div className="preview-side-item">
            <Users size={14} />
            <span>Clients</span>
          </div>
          <div className="preview-side-item">
            <Activity size={14} />
            <span>Activity</span>
          </div>

          <div className="preview-sidebar-bottom">
            <div className="preview-avatar">U</div>
            <div>
              <strong>Your workspace</strong>
              <span>Freelancer plan</span>
            </div>
          </div>
        </aside>

        <div className="preview-main">
          <div className="preview-heading">
            <div>
              <span className="preview-eyebrow">YOUR WORKSPACE</span>
              <h3>Good work, in progress.</h3>
              <p>Here's what's happening with your projects.</p>
            </div>
            <button className="preview-add" type="button" aria-label="Add project">
              <Plus size={16} />
            </button>
          </div>

          <div className="preview-stats">
            <div className="preview-stat">
              <span>Active projects</span>
              <strong>08</strong>
              <small><Activity size={11} /> In progress</small>
            </div>
            <div className="preview-stat">
              <span>Awaiting review</span>
              <strong>03</strong>
              <small><Clock3 size={11} /> Needs attention</small>
            </div>
          </div>

          <div className="preview-project">
            <div className="preview-project-heading">
              <div>
                <span className="preview-eyebrow">RECENT PROJECT</span>
                <h4>Website redesign</h4>
              </div>
              <span className="preview-status">In progress</span>
            </div>

            <div className="preview-project-meta">
              <span><CalendarDays size={12} /> Due 24 Dec</span>
              <span><Users size={12} /> Acme Studio</span>
            </div>

            <div className="preview-progress-label">
              <span>Project progress</span>
              <strong>75%</strong>
            </div>
            <div className="preview-progress-track">
              <span />
            </div>

            <div className="preview-milestone">
              <div className="milestone-check"><Check size={12} /></div>
              <div>
                <strong>Homepage design</strong>
                <span>Approved by client</span>
              </div>
              <span className="milestone-done">Done</span>
            </div>

            <div className="preview-milestone">
              <div className="milestone-pending"><Clock3 size={12} /></div>
              <div>
                <strong>Final development</strong>
                <span>Ready for review</span>
              </div>
              <span className="milestone-review">Review</span>
            </div>
          </div>
        </div>
      </div>

      <div className="preview-bottom">
        <span><ShieldCheck size={13} /> Private client view</span>
        <span>One clear picture.</span>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="hero section-container">
      <div className="hero-content">
        <div className="eyebrow">
          <Sparkles size={14} />
          A CLEARER WAY TO WORK TOGETHER
        </div>

        <h1>
          Your work.
          <br />
          Their view.
          <br />
          <span>One clear picture.</span>
        </h1>

        <p className="hero-description">
          The client collaboration workspace for freelancers and agencies.
          Manage projects, share progress and make every client feel in the loop.
        </p>

        <div className="hero-buttons" id="get-started">
          <a href="#features" className="primary-button">
            Explore ClientMirror <ArrowRight size={17} />
          </a>
          <a href="#how-it-works" className="secondary-button">
            See how it works
            <ArrowUpRight size={16} />
          </a>
        </div>

        <div className="hero-trust">
          <div className="trust-icon">
            <ShieldCheck size={17} />
          </div>
          <p>Built for independent creators and growing teams.</p>
        </div>
      </div>

      <div className="hero-visual">
        <div className="visual-orbit orbit-one" />
        <div className="visual-orbit orbit-two" />
        <div className="visual-glow" />

        <div className="hero-scene-layer">
          <HeroScene />
        </div>

        <ProductPreview />

        <div className="floating-card card-progress">
          <div className="mini-icon"><Check size={15} /></div>
          <div>
            <strong>Milestone approved</strong>
            <span>Your client approved the design.</span>
          </div>
        </div>

        <div className="floating-card card-feedback">
          <div className="feedback-dot" />
          <div>
            <strong>Client feedback</strong>
            <span>Everything looks great!</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section className="features section-container" id="features">
      <div className="section-heading">
        <span className="section-label">MADE FOR BETTER COLLABORATION</span>
        <h2>
          Less chasing.
          <br />
          <span>More creating.</span>
        </h2>
        <p>
          Stop managing scattered conversations. Bring your client
          collaboration into one clear workspace.
        </p>
      </div>

      <div className="feature-grid">
        {features.map((feature) => {
          const Icon = feature.icon;

          return (
            <article className="feature-card" key={feature.number}>
              <div className="feature-card-top">
                <div className="feature-icon">
                  <Icon size={22} />
                </div>
                <span className="feature-number">{feature.number}</span>
              </div>

              <h3>{feature.title}</h3>
              <p>{feature.description}</p>

              <div className="feature-card-bottom">
                <span>{feature.tag}</span>
                <ArrowUpRight size={17} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="how-section" id="how-it-works">
      <div className="section-container">
        <div className="section-heading">
          <span className="section-label">A SIMPLE WORKFLOW</span>
          <h2>
            From kickoff
            <br />
            to <span>approved.</span>
          </h2>
          <p>
            A straightforward process that helps you and your clients
            stay on the same page.
          </p>
        </div>

        <div className="steps-grid">
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <article className="step-card" key={step.number}>
                <div className="step-card-top">
                  <span className="step-number">{step.number}</span>
                  <div className="step-icon"><Icon size={20} /></div>
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
                <span className="step-decoration" />
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section className="pricing-section section-container" id="pricing">
      <div className="pricing-content">
        <span className="section-label">YOUR WORK. ONE WORKSPACE.</span>
        <h2>
          Make every
          <br />
          project feel <span>clear.</span>
        </h2>
        <p>
          Give your clients a better experience from the first project
          update to the final approval. Less confusion for them, more
          room for you to create.
        </p>
        <a href="#get-started" className="primary-button">
          Discover the workspace <ArrowRight size={17} />
        </a>
      </div>

      <div className="pricing-card">
        <div className="pricing-card-glow" />
        <div className="pricing-card-header">
          <div className="pricing-card-icon"><Layers3 size={20} /></div>
          <span className="plan-label">THE CLIENTMIRROR WORKSPACE</span>
        </div>

        <div className="price-text">
          One place.
          <br />
          <span>Every project.</span>
        </div>

        <p className="pricing-description">
          Everything you need to keep client work organised.
        </p>

        <ul>
          <li><Check size={16} /> Organised project spaces</li>
          <li><Check size={16} /> Client-friendly progress updates</li>
          <li><Check size={16} /> Deliverable reviews and feedback</li>
          <li><Check size={16} /> Clear milestone approvals</li>
          <li><Check size={16} /> Private client views</li>
        </ul>

        <div className="pricing-note">
          <Sparkles size={14} />
          <span>Built to make collaboration feel effortless.</span>
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="final-cta section-container">
      <div className="final-cta-glow" />
      <div className="final-cta-content">
        <span className="section-label">A BETTER WAY TO WORK</span>
        <h2>
          Keep the work moving.
          <br />
          <span>Keep everyone in the loop.</span>
        </h2>
        <p>
          One workspace for you. A clear view for every client.
        </p>
        <a href="#get-started" className="primary-button">
          Explore ClientMirror <ArrowRight size={17} />
        </a>
      </div>
      <div className="final-cta-decoration">
        <Layers3 size={100} strokeWidth={0.8} />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer section-container">
      <div className="footer-main">
        <div className="footer-brand">
          <Brand />
          <p>One workspace. Clear progress. Happier clients.</p>
        </div>

        <div className="footer-links">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#pricing">About the workspace</a>
          <a href="#get-started">
            <CircleHelp size={14} /> Contact
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {CURRENT_YEAR} ClientMirror. All rights reserved.</span>
        <span>Designed for clearer collaboration.</span>
      </div>
    </footer>
  );
}

function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <Pricing />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/client/login" element={<ClientLogin />} />
      <Route path="/invite/:token" element={<ClientRegister />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/client/dashboard" element={<ClientPortal />} />
      <Route
        path="/client/accept-invitation"
        element={<AcceptInvitation />}
      />
      <Route
        path="/client/projects/:projectId"
        element={<ClientProjectDetails />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}