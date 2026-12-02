
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Lock,
  Building2,
  ArrowRight,
} from "lucide-react";

const API_BASE_URL = "http://65.0.11.153/api";

const DEPARTMENT_OPTIONS = [
  "Web Development",
  "Mobile Development",
  "AI / Machine Learning",
  "Data Science",
  "DevOps / Cloud",
  "Cyber Security",
  "UI / UX Design",
  "Finance",
  "Marketing",
  "Other",
];

const SKILL_SUGGESTIONS = {
  "Web Development": [
    "HTML", "CSS", "JavaScript", "React", "Node.js",
    "Express.js", "MongoDB", "Next.js", "TypeScript",
  ],
  "Mobile Development": [
    "React Native", "Flutter", "Dart", "Kotlin", "Swift", "Firebase",
  ],
  "AI / Machine Learning": [
    "Python", "Machine Learning", "Deep Learning",
    "TensorFlow", "PyTorch", "NLP", "Generative AI",
  ],
  "Data Science": [
    "Python", "SQL", "Pandas", "NumPy",
    "Power BI", "Tableau", "Statistics",
  ],
  "DevOps / Cloud": [
    "AWS", "Azure", "Docker", "Kubernetes",
    "Linux", "CI/CD", "Terraform",
  ],
  "Cyber Security": [
    "Network Security", "Linux", "Penetration Testing",
    "OWASP", "Python", "SIEM",
  ],
  "UI / UX Design": [
    "Figma", "Wireframing", "Prototyping",
    "User Research", "Adobe XD",
  ],
  Finance: [
    "Excel", "Financial Analysis", "Accounting",
    "Financial Modelling", "Tally",
  ],
  Marketing: [
    "SEO", "Social Media Marketing", "Content Writing",
    "Google Analytics", "Email Marketing",
  ],
  Other: [
    "Communication", "Problem Solving",
    "Project Management", "Excel",
  ],
};

const Register = () => {
  const navigate = useNavigate();

  const [departmentChoice, setDepartmentChoice] = useState("");
  const [customDepartment, setCustomDepartment] = useState("");
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addSkill = (value) => {
    const cleanedSkill = String(value || "").replace(/,/g, "").trim();

    if (!cleanedSkill) return;

    const alreadyAdded = skills.some(
      (skill) => skill.toLowerCase() === cleanedSkill.toLowerCase()
    );

    if (!alreadyAdded) {
      setSkills((current) => [...current, cleanedSkill]);
    }

    setSkillInput("");
  };

  const removeSkill = (skillToRemove) => {
    setSkills((current) =>
      current.filter((skill) => skill !== skillToRemove)
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    const form = e.currentTarget;

    const name = form.elements.namedItem("name")?.value.trim();
    const email = form.elements
      .namedItem("register-email")
      ?.value.trim()
      .toLowerCase();

    const password = form.elements.namedItem("register-password")?.value;
    const confirmPassword =
      form.elements.namedItem("confirm-password")?.value;

    const department =
      departmentChoice === "Other"
        ? customDepartment.trim()
        : departmentChoice.trim();

    const submittedSkills = [...skills];
    const pendingSkill = skillInput.trim();

    if (
      pendingSkill &&
      !submittedSkills.some(
        (skill) => skill.toLowerCase() === pendingSkill.toLowerCase()
      )
    ) {
      submittedSkills.push(pendingSkill);
    }

    // Required field validation
    if (!name || !email || !password || !confirmPassword) {
      alert("Please fill in all required fields.");
      return;
    }

    if (password.length < 8) {
      alert("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    if (!department) {
      alert("Please select or enter your department.");
      return;
    }

    if (departmentChoice === "Other" && !customDepartment.trim()) {
      alert("Please enter your department.");
      return;
    }

    if (submittedSkills.length === 0) {
      alert("Please add at least one skill.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
          department,
          skills: submittedSkills,
        }),
      });

      const responseText = await response.text();

      let data = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = {
          message: responseText || "Invalid server response.",
        };
      }

      console.log("Register response:", data);
      console.log("Registration status:", response.status);

      if (!response.ok) {
        if (response.status === 409) {
          alert(
            "This email is already registered. Please sign in using your existing account."
          );
          navigate("/login");
        } else {
          alert(
            data.message ||
              data.error ||
              `Registration failed (${response.status}).`
          );
        }

        return;
      }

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

      // Do not enter dashboard without authentication
      if (!token || typeof token !== "string") {
        alert(
          "Your account was created, but the server did not return a login token. Please sign in."
        );

        navigate("/login", { replace: true });
        return;
      }

      // Save authentication details
      localStorage.setItem("token", token);

      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      } else {
        localStorage.removeItem("user");
      }

      // Notify ProjectContext about authentication
      window.dispatchEvent(new Event("teamflow:auth-changed"));

      alert(data.message || "Account created successfully!");

      navigate("/dashboard", { replace: true });

    } catch (error) {
      console.error("Register API error:", error);

      alert(
        "Unable to connect to the backend server. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">

      {/* LEFT BRANDING SECTION */}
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
            <p className="auth-tagline">BUILD. TRACK. DELIVER.</p>

            <h1>
              Your team's work,
              <span> all in one place.</span>
            </h1>

            <p>
              Create projects, assign work,
              track progress, and keep everyone
              accountable from one workspace.
            </p>
          </div>

          <div className="auth-feature-list">
            <div><span>✓</span> Organize projects</div>
            <div><span>✓</span> Assign &amp; track tasks</div>
            <div><span>✓</span> Stay ahead of deadlines</div>
          </div>

        </div>
      </div>

      {/* REGISTER SECTION */}
      <div className="auth-form-section">
        <div className="auth-form-container">

          {/* MOBILE LOGO */}
          <div className="auth-mobile-logo">
            <div className="auth-logo-icon">T</div>
            <h2>TeamFlow</h2>
            <span>AI</span>
          </div>

          {/* HEADING */}
          <div className="auth-heading">
            <p>GET STARTED</p>
            <h1>Create your account</h1>
            <span>
              Start managing your team more effectively.
            </span>
          </div>

          {/* FORM */}
          <form onSubmit={handleSubmit} className="register-form">

            {/* NAME */}
            <div className="auth-input-group">
              <label htmlFor="name">Full name</label>

              <div className="auth-input-wrapper">
                <User size={18} />
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Harshita Kapoor"
                  autoComplete="name"
                  required
                />
              </div>
            </div>

            {/* EMAIL */}
            <div className="auth-input-group">
              <label htmlFor="register-email">Email address</label>

              <div className="auth-input-wrapper">
                <Mail size={18} />
                <input
                  id="register-email"
                  name="register-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div className="auth-input-group">
              <label htmlFor="register-password">Password</label>

              <div className="auth-input-wrapper">
                <Lock size={18} />
                <input
                  id="register-password"
                  name="register-password"
                  type="password"
                  placeholder="Create a password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>
            </div>

            {/* CONFIRM PASSWORD */}
            <div className="auth-input-group">
              <label htmlFor="confirm-password">Confirm password</label>

              <div className="auth-input-wrapper">
                <Lock size={18} />
                <input
                  id="confirm-password"
                  name="confirm-password"
                  type="password"
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>
            </div>

            {/* DEPARTMENT */}
            <div className="auth-input-group">
              <label htmlFor="department">Department</label>

              <div className="auth-input-wrapper">
                <Building2 size={18} />

                <select
                  id="department"
                  name="department"
                  value={departmentChoice}
                  onChange={(e) => setDepartmentChoice(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    Select your department
                  </option>

                  {DEPARTMENT_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              {departmentChoice === "Other" && (
                <div
                  className="auth-input-wrapper"
                  style={{ marginTop: "10px" }}
                >
                  <Building2 size={18} />

                  <input
                    id="custom-department"
                    name="custom-department"
                    type="text"
                    value={customDepartment}
                    onChange={(e) => setCustomDepartment(e.target.value)}
                    placeholder="Enter your department"
                    required
                  />
                </div>
              )}
            </div>

            {/* SKILLS */}
            <div className="auth-input-group">
              <label htmlFor="register-skill-input">
                Skills <span style={{ color: "#ef4444" }}>*</span>
              </label>

              <p
                style={{
                  margin: "0 0 9px",
                  color: "#94a3b8",
                  fontSize: "13px",
                }}
              >
                Add the skills you know. You can select suggestions or type your own.
              </p>

              <div
                className="auth-input-wrapper"
                style={{ gap: "8px" }}
              >
                <input
                  id="register-skill-input"
                  name="skillInput"
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addSkill(skillInput);
                    }
                  }}
                  placeholder="e.g. React, Python, SQL"
                  aria-label="Enter a skill"
                />

                <button
                  type="button"
                  onClick={() => addSkill(skillInput)}
                  disabled={!skillInput.trim()}
                  style={{
                    border: 0,
                    borderRadius: "8px",
                    padding: "8px 13px",
                    background: "#14b8a6",
                    color: "#062b2b",
                    fontWeight: 700,
                    cursor: skillInput.trim() ? "pointer" : "not-allowed",
                    opacity: skillInput.trim() ? 1 : 0.55,
                    whiteSpace: "nowrap",
                  }}
                >
                  Add
                </button>
              </div>

              {/* SELECTED SKILLS */}
              {skills.length > 0 && (
                <div
                  aria-live="polite"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginTop: "12px",
                  }}
                >
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "7px",
                        padding: "7px 10px",
                        borderRadius: "20px",
                        background: "rgba(20, 184, 166, 0.14)",
                        border: "1px solid rgba(20, 184, 166, 0.45)",
                        color: "#99f6e4",
                        fontSize: "13px",
                      }}
                    >
                      {skill}

                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        style={{
                          border: 0,
                          background: "transparent",
                          color: "inherit",
                          cursor: "pointer",
                          padding: 0,
                          fontSize: "16px",
                          lineHeight: 1,
                        }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* SKILL SUGGESTIONS */}
              <div style={{ marginTop: "13px" }}>
                <span
                  style={{
                    display: "block",
                    color: "#94a3b8",
                    fontSize: "12px",
                    marginBottom: "8px",
                  }}
                >
                  Suggested skills for your department
                </span>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "7px",
                  }}
                >
                  {(SKILL_SUGGESTIONS[departmentChoice] ||
                    SKILL_SUGGESTIONS.Other)
                    .filter(
                      (suggestion) =>
                        !skills.some(
                          (skill) =>
                            skill.toLowerCase() === suggestion.toLowerCase()
                        )
                    )
                    .map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => addSkill(suggestion)}
                        style={{
                          border: "1px solid rgba(148, 163, 184, 0.3)",
                          borderRadius: "16px",
                          padding: "6px 10px",
                          background: "rgba(15, 23, 42, 0.55)",
                          color: "#cbd5e1",
                          cursor: "pointer",
                          fontSize: "12px",
                        }}
                      >
                        + {suggestion}
                      </button>
                    ))}
                </div>
              </div>

              <small
                style={{
                  display: "block",
                  marginTop: "8px",
                  color: "#94a3b8",
                }}
              >
                Add at least one skill to create your account.
              </small>
            </div>

            {/* TERMS */}
            <div className="terms-checkbox">
              <label>
                <input type="checkbox" required />
                <span>
                  I agree to the Terms of Service and Privacy Policy.
                </span>
              </label>
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              className="auth-submit-button"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating Account..." : "Create Account"}
              <ArrowRight size={18} />
            </button>

          </form>

          {/* DIVIDER */}
          <div className="auth-divider">
            <span>OR</span>
          </div>

          {/* LOGIN */}
          <p className="auth-switch">
            Already have an account?{" "}
            <Link to="/login">Sign in</Link>
          </p>

          <p className="auth-demo-note">
            Secure registration • TeamFlow
          </p>

        </div>
      </div>
    </div>
  );
};

export default Register;
