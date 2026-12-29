
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  LayoutDashboard,
  FileText,
  BriefcaseBusiness,
  Sparkles,
  Settings,
  LogOut,
  Upload,
  Target,
  TrendingUp,
  Clock3,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Menu,
  X,
  ExternalLink,
  Send,
  Play,
} from "lucide-react";

const apiOrigin = (import.meta.env.VITE_API_ORIGIN || "").replace(/\/+$/, "");
const aiOrigin = (import.meta.env.VITE_AI_ORIGIN || "/ai-api").replace(/\/+$/, "");
const API = `${apiOrigin}/api/v1`;
const AI_API = `${aiOrigin}/api/v1`;

function buildJobPlatformLinks(role, company, location) {
  const cleanRole = (role || "Software Developer").trim();
  const cleanCompany = (company || "").trim();
  const cleanLocation = (location || "").trim();
  const query = [cleanRole, cleanCompany].filter(Boolean).join(" ");
  const encodedQuery = encodeURIComponent(query);
  const encodedLoc = encodeURIComponent(cleanLocation);
  const slugQuery = query.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slugLoc = cleanLocation.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  return [
    {
      name: "LinkedIn",
      color: "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100",
      url: `https://www.linkedin.com/jobs/search/?keywords=${encodedQuery}${cleanLocation ? `&location=${encodedLoc}` : ""}`,
      desc: "Search & apply on LinkedIn Jobs",
    },
    {
      name: "Naukri",
      color: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100",
      url: slugLoc
        ? `https://www.naukri.com/${slugQuery}-jobs-in-${slugLoc}`
        : `https://www.naukri.com/${slugQuery}-jobs`,
      desc: "Explore matching jobs on Naukri.com",
    },
    {
      name: "Internshala",
      color: "bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100",
      url: `https://internshala.com/internships/keywords-${encodedQuery}/`,
      desc: "Internships & fresher roles on Internshala",
    },
    {
      name: "Unstop",
      color: "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100",
      url: `https://unstop.com/jobs?searchTerm=${encodedQuery}`,
      desc: "Jobs, internships & hiring challenges",
    },
    {
      name: "Indeed",
      color: "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100",
      url: `https://in.indeed.com/jobs?q=${encodedQuery}${cleanLocation ? `&l=${encodedLoc}` : ""}`,
      desc: "Browse listings on Indeed India",
    },
    {
      name: "Wellfound",
      color: "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100",
      url: `https://wellfound.com/jobs?q=${encodedQuery}`,
      desc: "Startup roles on Wellfound (AngelList)",
    },
  ];
}

function formatFileSize(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getError(error) {
  const status = error.response?.status;
  if (status === 502 || status === 503 || status === 504) {
    return "Backend server is unreachable (port 8080). Please start the Spring Boot backend and try again.";
  }
  return (
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.response?.data?.detail ||
    error.message ||
    "Something went wrong. Please try again."
  );
}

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
  const [email, setEmail] = useState("candidate.test01@example.com");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [lastResumeId, setLastResumeId] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [savedResumes, setSavedResumes] = useState([]);
  const [resumesLoading, setResumesLoading] = useState(false);
  const [jobRole, setJobRole] = useState("Software Developer");
  const [jobCompany, setJobCompany] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [coachMessages, setCoachMessages] = useState([
    {
      role: "assistant",
      headline: "Welcome to AI Career Coach",
      text: "Ask me how to boost your match score, build a 2-week study plan, prepare for your interview, or rewrite your resume summary.",
    },
  ]);
  const [coachInput, setCoachInput] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const authHeaders = {
    Authorization: `Bearer ${token}`,
  };

  async function fetchMyResumes(currentToken = token) {
    if (!currentToken) return;
    setResumesLoading(true);
    try {
      const response = await axios.get(`${API}/candidate/resumes`, {
        headers: { Authorization: `Bearer ${currentToken}` },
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
    if (token && user) {
      fetchMyResumes(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoginLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, {
        email,
        password,
      });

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
      await axios.post(`${API}/auth/register`, {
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

  async function askCoach(questionText) {
    const text = (questionText ?? coachInput).trim();
    if (!text) return;
    setCoachInput("");
    setCoachMessages((prev) => [...prev, { role: "user", text }]);
    setCoachLoading(true);
    try {
      const response = await axios.post(`${AI_API}/coach/chat`, {
        question: text,
        detectedSkills: Array.isArray(analysis?.detectedSkills) ? analysis.detectedSkills : [],
        matchedSkills: Array.isArray(analysis?.matchedSkills) ? analysis.matchedSkills : [],
        missingSkills: Array.isArray(analysis?.missingSkills) ? analysis.missingSkills : [],
        missingSections: Array.isArray(analysis?.missingSections) ? analysis.missingSections : [],
        resumeScore: Number(analysis?.resumeScore ?? 0),
        matchScore: analysis?.jobDescriptionProvided ? Number(analysis?.matchScore ?? 0) : null,
        jobRole,
      });
      setCoachMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          headline: response.data?.headline || "Career Coach",
          text: response.data?.reply || "Here is your tailored advice.",
        },
      ]);
    } catch (err) {
      setCoachMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          headline: "Unable to reach AI Coach",
          text: getError(err),
        },
      ]);
    } finally {
      setCoachLoading(false);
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

  async function runAnalysis(resumeId, jdText) {
    const analysisResponse = await axios.post(
      `${API}/candidate/resumes/${resumeId}/analyze`,
      { jobDescription: jdText || "" },
      {
        headers: authHeaders,
        timeout: 180000,
      }
    );
    setAnalysis(analysisResponse.data);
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

      // First, upload the resume to the Spring Boot backend.
      const uploadResponse = await axios.post(
        `${API}/candidate/resumes`,
        formData,
        {
          headers: {
            ...authHeaders,
            "Content-Type": "multipart/form-data",
          },
          timeout: 180000,
        }
      );

      const resumeId = uploadResponse.data.resumeId;

      if (!resumeId) {
        throw new Error("Resume uploaded, but the response did not contain a resume ID.");
      }

      setLastResumeId(resumeId);
      fetchMyResumes();

      // Next, ask the backend to send the resume (and optional job description) to the AI service.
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

  if (!token || !user) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-8">
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-indigo-600 text-white p-3 rounded-xl">
              <Sparkles size={25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">CareerPilot</h1>
              <p className="text-sm text-slate-500">AI Career Platform</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">
            {authMode === "login" ? "Welcome back!" : "Create your account"}
          </h2>
          <p className="text-sm text-slate-500 mt-2 mb-7">
            {authMode === "login"
              ? "Log in to analyze your resume and improve your career profile."
              : "Sign up as a candidate to start analyzing your resume."}
          </p>

          {error && <AlertMessage type="error" message={error} />}
          {message && <AlertMessage type="success" message={message} />}

          <form
            onSubmit={authMode === "login" ? handleLogin : handleRegister}
            className="space-y-5"
          >
            {authMode === "register" && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Password
              </label>
              <input
                type="password"
                required
                minLength={authMode === "register" ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  authMode === "register"
                    ? "At least 8 characters"
                    : "Enter your password"
                }
                className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl py-3 font-semibold flex justify-center items-center gap-2"
            >
              {loginLoading && <LoaderCircle size={18} className="animate-spin" />}
              {authMode === "login"
                ? loginLoading
                  ? "Logging in..."
                  : "Login"
                : loginLoading
                ? "Creating account..."
                : "Create Account"}
            </button>
          </form>

          <p className="text-sm text-slate-600 text-center mt-6">
            {authMode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === "login" ? "register" : "login");
                setError("");
                setMessage("");
              }}
              className="text-indigo-600 hover:text-indigo-700 font-semibold"
            >
              {authMode === "login" ? "Sign up" : "Log in"}
            </button>
          </p>

          <p className="text-xs text-slate-400 text-center mt-7">
            © 2026 CareerPilot AI
          </p>
        </div>
      </div>
    );
  }

  const skills = Array.isArray(analysis?.detectedSkills)
    ? analysis.detectedSkills
    : [];

  const missingSections = Array.isArray(analysis?.missingSections)
    ? analysis.missingSections
    : [];

  const suggestions = Array.isArray(analysis?.suggestions)
    ? analysis.suggestions
    : [];

  const sections = analysis?.sections || {};
  const presentSections = Object.values(sections).filter(
    (value) => String(value).toLowerCase() === "present"
  ).length;

  const score = Number(analysis?.resumeScore ?? 0);
  const hasJdMatch = Boolean(analysis?.jobDescriptionProvided);
  const matchScore = Number(analysis?.matchScore ?? 0);
  const skillMatchScore = analysis?.skillMatchScore;
  const keywordMatchScore = Number(analysis?.keywordMatchScore ?? 0);
  const matchVerdict = analysis?.matchVerdict || "";
  const matchedSkills = Array.isArray(analysis?.matchedSkills)
    ? analysis.matchedSkills
    : [];
  const missingJobSkills = Array.isArray(analysis?.missingSkills)
    ? analysis.missingSkills
    : [];
  const interviewGroups = Array.isArray(analysis?.interviewQuestions)
    ? analysis.interviewQuestions
    : [];
  const totalInterviewQuestions = Number(analysis?.totalInterviewQuestions ?? 0);
  const displayRingScore = hasJdMatch ? matchScore : score;
  const scoreColor =
    displayRingScore >= 75
      ? "text-green-600"
      : displayRingScore >= 50
      ? "text-amber-600"
      : "text-red-600";

  const displayName = user.fullName || user.name || "Candidate";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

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
              <p className="text-xs text-slate-500">AI Career Platform</p>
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
            label="AI Career Coach"
            active={activeTab === "coach"}
            onClick={() => {
              setActiveTab("coach");
              setMobileMenu(false);
            }}
          />
        </nav>

        <div className="mt-auto">
          <SidebarItem icon={Settings} label="Settings" />

          <div className="bg-indigo-50 rounded-2xl p-4 mt-5">
            <Sparkles className="text-indigo-600 mb-3" size={22} />
            <h3 className="font-semibold text-sm text-slate-900">
              Improve your career
            </h3>
            <p className="text-xs text-slate-500 mt-2 leading-5">
              Upload your resume to get AI-powered insights and suggestions.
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
              <h2 className="font-semibold text-slate-900">
                {activeTab === "resumes"
                  ? "My Resumes"
                  : activeTab === "matching"
                  ? "Job Matching & Platforms"
                  : activeTab === "coach"
                  ? "AI Career Coach"
                  : "Dashboard"}
              </h2>
              <p className="text-xs text-slate-500">
                {activeTab === "resumes"
                  ? "All your uploaded resumes saved securely"
                  : activeTab === "matching"
                  ? "Match your resume & apply on top job platforms"
                  : activeTab === "coach"
                  ? "Personalized career & interview coaching"
                  : "Your career overview"}
              </p>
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
                Hello, {displayName.split(" ")[0]} 👋
              </h1>
              <p className="text-slate-500 mt-2 text-sm">
                Upload your latest resume to receive an AI analysis.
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
                  Uploading the file and checking its content. This may take a little time.
                </p>
              </div>
            </div>
          )}

          {activeTab === "resumes" && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="font-bold text-lg text-slate-900">
                    My Uploaded Resumes ({savedResumes.length})
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Every resume you upload is saved here. Select any previous resume to analyze or match against a new JD.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={uploadLoading}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 w-fit"
                >
                  <Upload size={16} />
                  Upload New Resume
                </button>
              </div>

              {resumesLoading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
                  <LoaderCircle size={18} className="animate-spin" />
                  Loading your resumes...
                </div>
              ) : savedResumes.length > 0 ? (
                <div className="space-y-3">
                  {savedResumes.map((r) => {
                    const isSelected = r.resumeId === lastResumeId;
                    return (
                      <div
                        key={r.resumeId}
                        className={`border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                          isSelected
                            ? "border-indigo-300 bg-indigo-50/40"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="bg-indigo-50 text-indigo-600 p-2.5 rounded-xl shrink-0">
                            <FileText size={20} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-slate-900 truncate">
                              {r.fileName}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {r.fileType} · {formatFileSize(r.fileSize)}
                              {r.uploadedAt
                                ? ` · Uploaded ${new Date(r.uploadedAt).toLocaleString()}`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectSavedResume(r.resumeId)}
                          disabled={uploadLoading}
                          className="bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 w-fit shrink-0"
                        >
                          <Play size={14} />
                          {isSelected ? "Re-Analyze" : "Load & Analyze"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyText text="You haven't uploaded any resumes yet. Click 'Upload New Resume' to get started." />
              )}
            </div>
          )}

          {activeTab === "matching" && (
            <div className="space-y-6 mb-8">
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                  <BriefcaseBusiness size={20} className="text-indigo-600" />
                  Apply on Top Job Platforms
                </h2>
                <p className="text-sm text-slate-500 mt-1 mb-5">
                  Enter your target job role and optional company or location to jump directly to live listings on LinkedIn, Naukri, Internshala, Unstop, Indeed, and Wellfound.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Job Role
                    </label>
                    <input
                      type="text"
                      value={jobRole}
                      onChange={(e) => setJobRole(e.target.value)}
                      placeholder="e.g., Java Developer, Data Analyst"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Company (optional)
                    </label>
                    <input
                      type="text"
                      value={jobCompany}
                      onChange={(e) => setJobCompany(e.target.value)}
                      placeholder="e.g., TCS, Infosys, Google"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Location (optional)
                    </label>
                    <input
                      type="text"
                      value={jobLocation}
                      onChange={(e) => setJobLocation(e.target.value)}
                      placeholder="e.g., Bangalore, Hyderabad, Remote"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {buildJobPlatformLinks(jobRole, jobCompany, jobLocation).map((p) => (
                    <a
                      key={p.name}
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`border rounded-2xl p-4 flex items-center justify-between gap-3 transition ${p.color}`}
                    >
                      <div>
                        <p className="font-bold text-sm">{p.name}</p>
                        <p className="text-xs opacity-80 mt-0.5">{p.desc}</p>
                      </div>
                      <ExternalLink size={18} className="shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "coach" && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                    <Sparkles size={20} className="text-indigo-600" />
                    AI Career Coach
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Get tailored advice based on your latest resume, skills, and missing JD requirements.
                  </p>
                </div>
                {analysis && (
                  <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-3 py-1.5 rounded-lg font-medium w-fit">
                    Connected to your resume analysis
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 mb-5">
                {[
                  "How do I improve my match score?",
                  "Give me a 2-week study plan",
                  "How should I prepare for the interview?",
                  "What projects should I build?",
                  "Rewrite my resume summary",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={coachLoading}
                    onClick={() => askCoach(prompt)}
                    className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 px-3 py-2 rounded-xl font-medium transition disabled:opacity-60"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 h-96 overflow-y-auto space-y-4 mb-4">
                {coachMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                        msg.role === "user"
                          ? "bg-indigo-600 text-white"
                          : "bg-white border border-slate-200 text-slate-800"
                      }`}
                    >
                      {msg.headline && msg.role === "assistant" && (
                        <p className="font-bold text-indigo-700 mb-1.5 text-xs uppercase tracking-wide">
                          {msg.headline}
                        </p>
                      )}
                      {msg.text}
                    </div>
                  </div>
                ))}
                {coachLoading && (
                  <div className="flex items-center gap-2 text-slate-500 text-sm">
                    <LoaderCircle size={16} className="animate-spin" />
                    Thinking...
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  askCoach();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={coachInput}
                  onChange={(e) => setCoachInput(e.target.value)}
                  placeholder="Ask your career coach anything..."
                  className="flex-1 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={coachLoading || !coachInput.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-5 py-3 rounded-xl font-semibold text-sm flex items-center gap-2"
                >
                  <Send size={16} />
                  Send
                </button>
              </form>
            </div>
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
          <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
            <StatCard
              title={hasJdMatch ? "JD Match Score" : "Resume Score"}
              value={analysis ? `${hasJdMatch ? matchScore : score}/100` : "—"}
              change={
                hasJdMatch
                  ? matchVerdict
                  : analysis
                  ? "Paste a JD for match score"
                  : "Upload a resume to begin"
              }
              icon={FileText}
            />
            <StatCard
              title={hasJdMatch ? "Skills Matched" : "Skills Identified"}
              value={
                analysis
                  ? hasJdMatch
                    ? `${matchedSkills.length}/${(analysis.jobSkills || []).length}`
                    : skills.length
                  : "—"
              }
              change={hasJdMatch ? "JD skills found in resume" : "Detected in your resume"}
              icon={Target}
            />
            <StatCard
              title={hasJdMatch ? "Content Similarity" : "Sections Present"}
              value={
                analysis
                  ? hasJdMatch
                    ? `${keywordMatchScore}%`
                    : presentSections
                  : "—"
              }
              change={hasJdMatch ? "TF-IDF keyword overlap" : "Resume sections detected"}
              icon={CheckCircle2}
            />
            <StatCard
              title={hasJdMatch ? "Missing JD Skills" : "Missing Sections"}
              value={
                analysis
                  ? hasJdMatch
                    ? missingJobSkills.length
                    : missingSections.length
                  : "—"
              }
              change={hasJdMatch ? "Skills to add for this role" : "Sections to consider adding"}
              icon={TrendingUp}
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
            <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="font-bold text-lg text-slate-900">
                    Latest Resume Analysis
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Results returned by your AI analysis service
                  </p>
                </div>
                <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-2 rounded-lg font-medium">
                  <Sparkles size={14} className="inline mr-1" />
                  AI Analysis
                </span>
              </div>

              {analysis ? (
                <div className="space-y-5">
                  <div className="bg-slate-50 rounded-xl p-4">
                    <p className="text-xs text-slate-500 mb-1">Analyzed file</p>
                    <p className="font-semibold text-slate-800 break-all">
                      {analysis.fileName || "Uploaded resume"}
                    </p>
                  </div>

                  {hasJdMatch && (
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="font-medium text-slate-700">
                            Job Description Match Score
                          </span>
                          <span className={`font-bold ${scoreColor}`}>
                            {matchScore}/100 · {matchVerdict}
                          </span>
                        </div>
                        <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full transition-all"
                            style={{ width: `${Math.min(100, Math.max(0, matchScore))}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <InfoBox
                          label="Skill Match"
                          value={skillMatchScore != null ? `${skillMatchScore}%` : "N/A"}
                        />
                        <InfoBox label="Keyword Match" value={`${keywordMatchScore}%`} />
                        <InfoBox label="ATS Score" value={`${score}/100`} />
                      </div>

                      {matchedSkills.length > 0 && (
                        <div>
                          <h3 className="font-semibold text-sm text-green-700 mb-2">
                            Matched Skills ({matchedSkills.length})
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {matchedSkills.map((item, index) => (
                              <span
                                key={`m-${index}`}
                                className="bg-green-50 text-green-700 border border-green-200 px-3 py-1.5 rounded-lg text-xs font-medium"
                              >
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {missingJobSkills.length > 0 && (
                        <div>
                          <h3 className="font-semibold text-sm text-red-700 mb-2">
                            Missing Skills for This Job ({missingJobSkills.length})
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {missingJobSkills.map((item, index) => (
                              <span
                                key={`miss-${index}`}
                                className="bg-red-50 text-red-700 border border-red-200 px-3 py-1.5 rounded-lg text-xs font-medium"
                              >
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {!hasJdMatch && (
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="font-medium text-slate-700">Resume score</span>
                        <span className={`font-bold ${scoreColor}`}>{score}/100</span>
                      </div>
                      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <InfoBox label="Email detected" value={analysis.emailDetected ? "Yes" : "No"} />
                    <InfoBox label="Phone detected" value={analysis.phoneDetected ? "Yes" : "No"} />
                  </div>

                  {missingSections.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-sm text-slate-800 mb-2">
                        Missing sections
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {missingSections.map((item, index) => (
                          <span key={index} className="bg-amber-50 text-amber-700 px-3 py-1.5 rounded-lg text-xs">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-12 text-center">
                  <div className="bg-indigo-50 text-indigo-600 rounded-2xl p-4 w-fit mx-auto mb-4">
                    <FileText size={32} />
                  </div>
                  <h3 className="font-semibold text-slate-800">No resume analyzed yet</h3>
                  <p className="text-sm text-slate-500 mt-2">
                    Upload a PDF or DOCX file to see your real analysis results here.
                  </p>
                  <button
                    onClick={() => fileInput.current?.click()}
                    className="mt-5 bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
                  >
                    Choose Resume
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="font-bold text-lg text-slate-900">
                {hasJdMatch ? "JD Match Score" : "Resume Score"}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                {hasJdMatch ? "Compared against your target job" : "Latest assessment"}
              </p>

              <div className="flex flex-col items-center py-8">
                <div
                  className="w-36 h-36 rounded-full flex items-center justify-center"
                  style={{
                    background: analysis
                      ? `conic-gradient(#4f46e5 ${displayRingScore}%, #e0e7ff ${displayRingScore}% 100%)`
                      : "#e0e7ff",
                  }}
                >
                  <div className="w-28 h-28 rounded-full bg-white flex flex-col items-center justify-center">
                    <p className="text-4xl font-bold text-slate-900">
                      {analysis ? displayRingScore : "—"}
                    </p>
                    <p className="text-xs text-slate-400">out of 100</p>
                  </div>
                </div>
                <span className="mt-5 bg-indigo-50 text-indigo-700 text-sm font-semibold px-4 py-2 rounded-full">
                  {hasJdMatch
                    ? matchVerdict
                    : analysis
                    ? "Analysis completed"
                    : "Awaiting resume"}
                </span>
              </div>

              <p className="text-xs text-slate-500 text-center">
                {hasJdMatch
                  ? "Weighted blend of Skill Match (55%), Keyword Similarity (25%), and ATS Completeness (20%)."
                  : "Paste a Job Description above to see the role-specific match score."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="font-bold text-lg text-slate-900">
                Your Technical Skills
              </h2>
              <p className="text-sm text-slate-500 mt-1 mb-6">
                Skills identified in your latest resume
              </p>

              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, index) => (
                    <span
                      key={`${skill}-${index}`}
                      className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-2 rounded-xl text-sm font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <EmptyText text="Upload and analyze a resume to display detected skills." />
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="font-bold text-lg text-slate-900">
                    Recommended Actions
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Suggestions from your resume analysis
                  </p>
                </div>
                <Sparkles className="text-indigo-600" />
              </div>

              {suggestions.length > 0 ? (
                suggestions.map((suggestion, index) => (
                  <Recommendation
                    key={index}
                    title={`Recommendation ${index + 1}`}
                    description={suggestion}
                  />
                ))
              ) : (
                <EmptyText text="Your resume improvement suggestions will appear here after analysis." />
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 mt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="font-bold text-lg text-slate-900">
                  Tailored 1-on-1 Interview Questions
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Auto-generated from this candidate's resume, skill gaps, and job description headings.
                </p>
              </div>
              {totalInterviewQuestions > 0 && (
                <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg font-semibold w-fit">
                  {totalInterviewQuestions} questions ready
                </span>
              )}
            </div>

            {interviewGroups.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {interviewGroups.map((group, gIdx) => (
                  <div
                    key={`${group.heading}-${gIdx}`}
                    className="bg-slate-50 border border-slate-200 rounded-2xl p-5"
                  >
                    <h3 className="font-semibold text-sm text-slate-900">
                      {group.heading}
                    </h3>
                    {group.description && (
                      <p className="text-xs text-slate-500 mt-1 mb-4">
                        {group.description}
                      </p>
                    )}
                    <div className="space-y-3">
                      {(group.questions || []).map((q, qIdx) => {
                        const badgeClass =
                          q.type === "Skill Gap"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : q.type === "Strength Check"
                            ? "bg-green-50 text-green-700 border-green-200"
                            : q.type === "JD Focus"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-indigo-50 text-indigo-700 border-indigo-200";
                        return (
                          <div
                            key={qIdx}
                            className="bg-white border border-slate-200 rounded-xl p-3.5"
                          >
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${badgeClass}`}>
                                {q.type}
                              </span>
                              <span className="text-[11px] font-medium text-slate-500">
                                {q.tag}
                              </span>
                            </div>
                            <p className="text-sm text-slate-800 leading-relaxed">
                              {q.question}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyText text="Upload a resume (and optionally paste a job description) to generate tailored interview questions grouped by JD headings." />
            )}
          </div>
          </>
          )}

          <p className="text-center text-xs text-slate-400 mt-10">
            © 2026 CareerPilot AI. Your career, powered by intelligence.
          </p>
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ icon: Icon, label, active = false, onClick }) {
  return (
    <button
      onClick={onClick || (() => {})}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
        active
          ? "bg-indigo-50 text-indigo-700"
          : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      <Icon size={19} />
      {label}
      {!active && label === "Settings" && (
        <span className="ml-auto text-[10px] text-slate-400">Soon</span>
      )}
    </button>
  );
}

function StatCard({ title, value, change, icon: Icon }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md transition">
      <div className="flex justify-between items-center mb-5">
        <p className="text-sm text-slate-500">{title}</p>
        <div className="bg-indigo-50 text-indigo-600 p-2.5 rounded-xl">
          <Icon size={20} />
        </div>
      </div>
      <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
      <p className="text-xs text-slate-400 mt-2">{change}</p>
    </div>
  );
}

function Recommendation({ title, description }) {
  return (
    <div className="flex gap-3 py-4 border-b border-slate-100 last:border-0">
      <div className="bg-indigo-50 text-indigo-600 rounded-xl p-2 h-fit">
        <Clock3 size={18} />
      </div>
      <div>
        <h3 className="font-semibold text-sm text-slate-800">{title}</h3>
        <p className="text-xs text-slate-500 mt-1">{description}</p>
      </div>
    </div>
  );
}

function InfoBox({ label, value }) {
  return (
    <div className="bg-slate-50 rounded-xl p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-semibold text-sm text-slate-800 mt-1">{value}</p>
    </div>
  );
}

function EmptyText({ text }) {
  return <p className="text-sm text-slate-400 py-6 text-center">{text}</p>;
}

function AlertMessage({ type, message }) {
  const success = type === "success";

  return (
    <div
      className={`mb-5 p-3 rounded-xl flex items-start gap-2 text-sm ${
        success
          ? "bg-green-50 border border-green-200 text-green-700"
          : "bg-red-50 border border-red-200 text-red-700"
      }`}
    >
      {success ? (
        <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
      ) : (
        <AlertCircle size={18} className="shrink-0 mt-0.5" />
      )}
      <span>{message}</span>
    </div>
  );
}
