import { LoaderCircle, Sparkles } from "lucide-react";
import AlertMessage from "../components/AlertMessage";

export default function AuthPage({
  authMode,
  setAuthMode,
  fullName,
  setFullName,
  email,
  setEmail,
  password,
  setPassword,
  loading,
  error,
  message,
  onLogin,
  onRegister,
  clearFeedback,
}) {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-5">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-indigo-600 text-white p-3 rounded-xl">
            <Sparkles size={25} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">CareerPilot</h1>
            <p className="text-sm text-slate-500">Smart Resume Analyzer</p>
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
          onSubmit={authMode === "login" ? onLogin : onRegister}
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
              placeholder="you@example.com"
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
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl py-3 font-semibold flex justify-center items-center gap-2"
          >
            {loading && <LoaderCircle size={18} className="animate-spin" />}
            {authMode === "login"
              ? loading
                ? "Logging in..."
                : "Login"
              : loading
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
              clearFeedback();
            }}
            className="text-indigo-600 hover:text-indigo-700 font-semibold"
          >
            {authMode === "login" ? "Sign up" : "Log in"}
          </button>
        </p>

        <p className="text-xs text-slate-400 text-center mt-7">
          © 2026 CareerPilot
        </p>
      </div>
    </div>
  );
}
