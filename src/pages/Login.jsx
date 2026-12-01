import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, ArrowRight } from "lucide-react";

const API_BASE_URL = "http://65.0.11.153/api";

const Login = () => {
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const form = e.currentTarget;
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;

    if (!email || !password) {
      alert("Please enter your email address and password.");
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      // Read as text first so an HTML/proxy error response does not cause
      // a second, confusing JSON parsing error.
      const responseText = await response.text();
      let data = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = { message: responseText || "The server returned an invalid response." };
      }

      console.log("Login response:", data);

      if (!response.ok) {
        alert(data.message || data.error || `Login failed (${response.status}).`);
        return;
      }

      // Support the common response shapes without assuming that a successful
      // HTTP response always contains an authentication token.
      const token =
        data.token ||
        data.accessToken ||
        data.data?.token ||
        data.data?.accessToken;

      const user =
        data.user ||
        data.data?.user ||
        data.data?.profile ||
        null;

      if (!token || typeof token !== "string") {
        console.error("Login succeeded but no token was returned:", data);
        alert("The server did not return an authentication token. Please check the backend login response.");
        return;
      }

      localStorage.setItem("token", token);

      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      } else {
        localStorage.removeItem("user");
      }

      // ProjectContext listens for this event so it can load protected data
      // after authentication, without making unauthenticated requests.
      window.dispatchEvent(new Event("teamflow:auth-changed"));

      navigate("/dashboard", { replace: true });
    } catch (error) {
      console.error("Login API error:", error);
      alert("Unable to connect to the backend server. Please check your connection and try again.");
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  };

  return (
    <div className="auth-page">
      {/* Left Branding Section */}
      <div className="auth-brand">
        <div className="auth-brand-content">
          <div className="auth-logo">
            <div className="auth-logo-icon">T</div>
            <div>
              <h2>TeamFlow</h2>
              <span>AI</span>
            </div>
          </div>

          <div className="auth-brand-text">
            <p className="auth-tagline">TEAM PRODUCTIVITY, SIMPLIFIED.</p>
            <h1>
              Keep your team
              <span> moving forward.</span>
            </h1>
            <p>
              Manage projects, track progress, monitor deadlines,
              and get intelligent insights about your team.
            </p>
          </div>

          <div className="auth-feature-list">
            <div><span>✓</span>Track team progress</div>
            <div><span>✓</span>Manage tasks &amp; deadlines</div>
            <div><span>✓</span>AI-powered insights</div>
          </div>
        </div>
      </div>

      {/* Login Section */}
      <div className="auth-form-section">
        <div className="auth-form-container">
          <div className="auth-mobile-logo">
            <div className="auth-logo-icon">T</div>
            <h2>TeamFlow</h2>
            <span>AI</span>
          </div>

          <div className="auth-heading">
            <p>WELCOME BACK</p>
            <h1>Sign in to your account</h1>
            <span>Enter your details to continue to TeamFlow.</span>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="auth-input-group">
              <label htmlFor="email">Email address</label>
              <div className="auth-input-wrapper">
                <Mail size={18} />
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="auth-input-group">
              <div className="password-label">
                <label htmlFor="password">Password</label>
                <Link to="/forgot-password">Forgot password?</Link>
              </div>
              <div className="auth-input-wrapper">
                <Lock size={18} />
                <input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>

            <div className="remember-me">
              <label>
                <input type="checkbox" />
                <span>Remember me</span>
              </label>
            </div>

            <button type="submit" className="auth-submit-button">
              Sign In
              <ArrowRight size={18} />
            </button>
          </form>

          <div className="auth-divider"><span>OR</span></div>

          <p className="auth-switch">
            Don&apos;t have an account?{" "}
            <Link to="/register">Create an account</Link>
          </p>

          <p className="auth-demo-note">Secure login • TeamFlow</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
