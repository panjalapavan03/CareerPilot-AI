import { useEffect, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  FileText,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { apiClient, authHeaders, getError } from "./api/client";
import AlertMessage from "./components/AlertMessage";
import SidebarItem from "./components/SidebarItem";
import AuthPage from "./pages/AuthPage";
import CoachPage from "./pages/CoachPage";
import DashboardPage from "./pages/DashboardPage";
import JobMatchingPage from "./pages/JobMatchingPage";
import ResumesPage from "./pages/ResumesPage";
import SettingsPage from "./pages/SettingsPage";

export default function App() {
  const fileInput = useRef(null);
  const jdRef = useRef(null);

  const [token, setToken] = useState(
    () => localStorage.getItem("careerpilot_token") || ""
  );
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("careerpilot_user") || "null");
    } catch {
      return null;
    }
  });

  const [authMode, setAuthMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [lastResumeId, setLastResumeId] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [savedResumes, setSavedResumes] = useState([]);
  const [resumesLoading, setResumesLoading] = useState(false);
  const [jobRole, setJobRole] = useState("");
  const [jobCompany, setJobCompany] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [coachMessages, setCoachMessages] = useState([
    {
      role: "assistant",
      headline: "Career Coach",
      text: "Ask me how to boost your match score, build a 2-week study plan, prepare for your interview, or draft a resume summary.",
    },
  ]);
  const [coachInput, setCoachInput] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  async function fetchMyResumes(currentToken = token) {
    if (!currentToken) return;
    setResumesLoading(true);
    try {
      const response = await apiClient.get("/candidate/resumes", {
        headers: authHeaders(currentToken),
      });
      const list = Array.isArray(response.data) ? response.data : [];
      setSavedResumes(list);
      if (!lastResumeId && list.length > 0) {
        setLastResumeId(list[0].resumeId);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setResumesLoading(false);
    }
  }

  useEffect(() => {
    if (!token || !user) return;
    let cancelled = false;

    apiClient
      .get("/candidate/resumes", {
        headers: authHeaders(token),
      })
      .then((response) => {
        if (cancelled) return;
        const list = Array.isArray(response.data) ? response.data : [];
        setSavedResumes(list);
        if (list.length > 0) {
          setLastResumeId((prev) => prev || list[0].resumeId);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.response?.status === 401) {
          localStorage.removeItem("careerpilot_token");
          localStorage.removeItem("careerpilot_user");
          setToken("");
          setUser(null);
          setAnalysis(null);
          setSavedResumes([]);
          setLastResumeId(null);
          setJobDescription("");
          setActiveTab("dashboard");
          setMessage("");
          setError("");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, user]);

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoginLoading(true);

    try {
      const response = await apiClient.post("/auth/login", { email, password });
      const data = response.data;

      if (!data.token) {
        throw new Error("Login response did not contain an authentication token.");
      }
      if (data.role && data.role !== "CANDIDATE") {
        throw new Error("Please log in with a candidate account.");
      }

      localStorage.setItem("careerpilot_token", data.token);
      localStorage.setItem("careerpilot_user", JSON.stringify(data));
      setToken(data.token);
      setUser(data);
      setPassword("");
      setMessage("Welcome to CareerPilot!");
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (fullName.trim().length < 3) {
      setError("Full name must be at least 3 characters.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoginLoading(true);
    try {
      await apiClient.post("/auth/register", {
        fullName: fullName.trim(),
        email,
        password,
      });
      setAuthMode("login");
      setPassword("");
      setMessage("Account created! Please log in with your email and password.");
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoginLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("careerpilot_token");
    localStorage.removeItem("careerpilot_user");
    setToken("");
    setUser(null);
    setAnalysis(null);
    setSavedResumes([]);
    setLastResumeId(null);
    setJobDescription("");
    setActiveTab("dashboard");
    setMessage("");
    setError("");
  }

  async function runAnalysis(resumeId, jdText) {
    const response = await apiClient.post(
      `/candidate/resumes/${resumeId}/analyze`,
      { jobDescription: jdText || "" },
      { headers: authHeaders(token) }
    );
    setAnalysis(response.data);
  }

  async function handleRematch() {
    if (!lastResumeId) {
      setError("Please upload a resume first.");
      return;
    }
    setError("");
    setMessage("");
    setUploadLoading(true);
    try {
      await runAnalysis(lastResumeId, jobDescription);
      setMessage(
        jobDescription.trim()
          ? "Resume matched against job description!"
          : "Resume re-analyzed successfully!"
      );
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        setError("Your session expired. Please log in again.");
      } else {
        setError(getError(err));
      }
    } finally {
      setUploadLoading(false);
    }
  }

  async function handleSelectSavedResume(resumeId) {
    setLastResumeId(resumeId);
    setError("");
    setMessage("");
    setUploadLoading(true);
    setActiveTab("dashboard");
    try {
      await runAnalysis(resumeId, jobDescription);
      setMessage(
        jobDescription.trim()
          ? "Saved resume matched against your job description!"
          : "Saved resume analyzed successfully!"
      );
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        setError("Your session expired. Please log in again.");
      } else {
        setError(getError(err));
      }
    } finally {
      setUploadLoading(false);
    }
  }

  async function handleDeleteResume(resumeId, fileName) {
    if (!window.confirm(`Delete "${fileName}"? This cannot be undone.`)) return;
    setError("");
    setMessage("");
    try {
      await apiClient.delete(`/candidate/resumes/${resumeId}`, {
        headers: authHeaders(token),
      });
      if (lastResumeId === resumeId) {
        setLastResumeId(null);
        setAnalysis(null);
      }
      await fetchMyResumes();
      setMessage("Resume deleted.");
    } catch (err) {
      setError(getError(err));
    }
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setMessage("");
    setAnalysis(null);

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    const validExtension = /\.(pdf|docx)$/i.test(file.name);

    if (!validExtension && !allowedTypes.includes(file.type)) {
      setError("Please select a PDF or DOCX resume.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("File size must be 10 MB or less.");
      return;
    }

    setUploadLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const uploadResponse = await apiClient.post("/candidate/resumes", formData, {
        headers: {
          ...authHeaders(token),
          "Content-Type": "multipart/form-data",
        },
      });

      const resumeId = uploadResponse.data.resumeId;
      if (!resumeId) {
        throw new Error("Resume uploaded, but no resume ID was returned.");
      }

      setLastResumeId(resumeId);
      fetchMyResumes();

      await runAnalysis(resumeId, jobDescription);
      setMessage(
        jobDescription.trim()
          ? "Resume uploaded and matched against job description!"
          : "Resume uploaded and analyzed successfully!"
      );
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        setError("Your session expired. Please log in again.");
      } else {
        setError(getError(err));
      }
    } finally {
      setUploadLoading(false);
    }
  }

  async function askCoach(questionText) {
    const text = (questionText ?? coachInput).trim();
    if (!text) return;
    setCoachInput("");
    setCoachMessages((prev) => [...prev, { role: "user", text }]);
    setCoachLoading(true);
    try {
      const hasExperience =
        String(analysis?.sections?.Experience || "").toLowerCase() === "present";
      const response = await apiClient.post(
        "/candidate/coach/chat",
        {
          question: text,
          detectedSkills: Array.isArray(analysis?.detectedSkills)
            ? analysis.detectedSkills
            : [],
          matchedSkills: Array.isArray(analysis?.matchedSkills)
            ? analysis.matchedSkills
            : [],
          missingSkills: Array.isArray(analysis?.missingSkills)
            ? analysis.missingSkills
            : [],
          missingSections: Array.isArray(analysis?.missingSections)
            ? analysis.missingSections
            : [],
          resumeScore: Number(analysis?.resumeScore ?? 0),
          matchScore: analysis?.jobDescriptionProvided
            ? Number(analysis?.matchScore ?? 0)
            : null,
          jobRole,
          hasExperience,
        },
        { headers: authHeaders(token) }
      );
      setCoachMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          headline: response.data?.headline || "Career Coach",
          text: response.data?.reply || "Here is your advice.",
        },
      ]);
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        setError("Your session expired. Please log in again.");
        return;
      }
      setCoachMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          headline: "Unable to reach Career Coach",
          text: getError(err),
        },
      ]);
    } finally {
      setCoachLoading(false);
    }
  }

  async function handleSaveName(newFullName) {
    setError("");
    setMessage("");
    setSettingsSaving(true);
    try {
      const response = await apiClient.put(
        "/users/me",
        { fullName: newFullName.trim() },
        { headers: authHeaders(token) }
      );
      const updatedUser = { ...user, fullName: response.data.fullName };
      localStorage.setItem("careerpilot_user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setMessage("Account updated successfully.");
    } catch (err) {
      setError(getError(err));
    } finally {
      setSettingsSaving(false);
    }
  }

  async function handleDeleteAccount() {
    setError("");
    setMessage("");
    setSettingsSaving(true);
    try {
      await apiClient.delete("/users/me", { headers: authHeaders(token) });
      handleLogout();
      setMessage("Your account and resumes have been deleted.");
    } catch (err) {
      setError(getError(err));
    } finally {
      setSettingsSaving(false);
    }
  }

  if (!token || !user) {
    return (
      <AuthPage
        authMode={authMode}
        setAuthMode={setAuthMode}
        fullName={fullName}
        setFullName={setFullName}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        loading={loginLoading}
        error={error}
        message={message}
        onLogin={handleLogin}
        onRegister={handleRegister}
        clearFeedback={() => {
          setError("");
          setMessage("");
        }}
      />
    );
  }

  const displayName = user.fullName || user.name || "Candidate";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const headerInfo = {
    dashboard: { title: "Dashboard", subtitle: "Your career overview" },
    resumes: { title: "My Resumes", subtitle: "All your uploaded resumes saved securely" },
    matching: { title: "Job Matching & Platforms", subtitle: "Match your resume & apply on top job platforms" },
    coach: { title: "Career Coach", subtitle: "Personalized career & interview coaching" },
    settings: { title: "Settings", subtitle: "Manage your account" },
  }[activeTab];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {mobileMenu && (
        <div
          className="fixed inset-0 bg-black/30 z-20 md:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <aside
        className={`fixed md:static z-30 inset-y-0 left-0 w-64 bg-white border-r border-slate-200 p-6 flex flex-col transition-transform ${
          mobileMenu ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2.5 rounded-xl text-white">
              <Sparkles size={23} />
            </div>
            <div>
              <h1 className="font-bold text-xl text-slate-900">CareerPilot</h1>
              <p className="text-xs text-slate-500">Smart Resume Analyzer</p>
            </div>
          </div>
          <button className="md:hidden" onClick={() => setMobileMenu(false)}>
            <X size={20} />
          </button>
        </div>

        <p className="text-xs font-semibold text-slate-400 mb-4">WORKSPACE</p>

        <nav className="space-y-2">
          <SidebarItem
            icon={LayoutDashboard}
            label="Dashboard"
            active={activeTab === "dashboard"}
            onClick={() => {
              setActiveTab("dashboard");
              setMobileMenu(false);
            }}
          />
          <SidebarItem
            icon={FileText}
            label={`My Resumes${savedResumes.length ? ` (${savedResumes.length})` : ""}`}
            active={activeTab === "resumes"}
            onClick={() => {
              setActiveTab("resumes");
              setMobileMenu(false);
              fetchMyResumes();
            }}
          />
          <SidebarItem
            icon={BriefcaseBusiness}
            label="Job Matching"
            active={activeTab === "matching"}
            onClick={() => {
              setActiveTab("matching");
              setMobileMenu(false);
            }}
          />
          <SidebarItem
            icon={Sparkles}
            label="Career Coach"
            active={activeTab === "coach"}
            onClick={() => {
              setActiveTab("coach");
              setMobileMenu(false);
            }}
          />
        </nav>

        <div className="mt-auto">
          <SidebarItem
            icon={Settings}
            label="Settings"
            active={activeTab === "settings"}
            onClick={() => {
              setActiveTab("settings");
              setMobileMenu(false);
            }}
          />

          <div className="bg-indigo-50 rounded-2xl p-4 mt-5">
            <Sparkles className="text-indigo-600 mb-3" size={22} />
            <h3 className="font-semibold text-sm text-slate-900">
              Improve your career
            </h3>
            <p className="text-xs text-slate-500 mt-2 leading-5">
              Upload your resume to get practical insights and suggestions.
            </p>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="bg-white border-b border-slate-200 px-5 md:px-10 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button className="md:hidden text-slate-600" onClick={() => setMobileMenu(true)}>
              <Menu />
            </button>
            <div>
              <h2 className="font-semibold text-slate-900">{headerInfo.title}</h2>
              <p className="text-xs text-slate-500">{headerInfo.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-semibold text-slate-800">{displayName}</p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
              {initials}
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <div className="p-5 md:p-10 max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <p className="text-sm text-slate-500 mb-2">Your career workspace</p>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
                Hello, {displayName.split(" ")[0]}
              </h1>
              <p className="text-slate-500 mt-2 text-sm">
                Upload your latest resume to receive a skill and JD match report.
              </p>
            </div>

            <button
              onClick={() => fileInput.current?.click()}
              disabled={uploadLoading}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-5 py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold shadow-lg shadow-indigo-100"
            >
              {uploadLoading ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Upload size={18} />
              )}
              {uploadLoading ? "Analyzing..." : "Upload Resume"}
            </button>

            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleUpload}
              className="hidden"
            />
          </div>

          {error && <AlertMessage type="error" message={error} />}
          {message && <AlertMessage type="success" message={message} />}

          {uploadLoading && (
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mb-6 flex items-center gap-3 text-indigo-700">
              <LoaderCircle className="animate-spin shrink-0" size={20} />
              <div>
                <p className="font-semibold text-sm">Analyzing your resume...</p>
                <p className="text-xs mt-1">
                  Server is waking up or processing your file. This may take a moment on free hosting.
                </p>
              </div>
            </div>
          )}

          {activeTab === "resumes" && (
            <ResumesPage
              savedResumes={savedResumes}
              resumesLoading={resumesLoading}
              lastResumeId={lastResumeId}
              uploadLoading={uploadLoading}
              onUploadNew={() => fileInput.current?.click()}
              onSelectResume={handleSelectSavedResume}
              onDeleteResume={handleDeleteResume}
            />
          )}

          {activeTab === "matching" && (
            <JobMatchingPage
              jobRole={jobRole}
              setJobRole={setJobRole}
              jobCompany={jobCompany}
              setJobCompany={setJobCompany}
              jobLocation={jobLocation}
              setJobLocation={setJobLocation}
            />
          )}

          {activeTab === "coach" && (
            <CoachPage
              analysis={analysis}
              coachMessages={coachMessages}
              coachInput={coachInput}
              setCoachInput={setCoachInput}
              coachLoading={coachLoading}
              onAskCoach={askCoach}
            />
          )}

          {activeTab === "settings" && (
            <SettingsPage
              user={user}
              saving={settingsSaving}
              onSaveName={handleSaveName}
              onDeleteAccount={handleDeleteAccount}
            />
          )}

          {(activeTab === "dashboard" || activeTab === "matching") && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div>
                  <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                    <BriefcaseBusiness size={20} className="text-indigo-600" />
                    Target Job Description
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Paste a job description to compute the JD Match Score, matched skills, and missing skills.
                  </p>
                </div>
                {lastResumeId && (
                  <button
                    type="button"
                    onClick={handleRematch}
                    disabled={uploadLoading}
                    className="bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shrink-0"
                  >
                    {uploadLoading ? "Matching..." : "Match Against JD"}
                  </button>
                )}
              </div>
              <textarea
                ref={jdRef}
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description here (e.g., Looking for a Java & Spring Boot developer with PostgreSQL, React, Docker, and REST API experience...)"
                className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
              />
            </div>
          )}

          {activeTab === "dashboard" && (
            <DashboardPage
              analysis={analysis}
              onChooseResume={() => fileInput.current?.click()}
            />
          )}

          <p className="text-center text-xs text-slate-400 mt-10">
            © 2026 CareerPilot. Smart Resume Analyzer &amp; Job Matching.
          </p>
        </div>
      </main>
    </div>
  );
}
