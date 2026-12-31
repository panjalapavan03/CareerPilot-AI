import { LoaderCircle, Send, Sparkles } from "lucide-react";

const QUICK_PROMPTS = [
  "How do I improve my match score?",
  "Give me a 2-week study plan",
  "How should I prepare for the interview?",
  "What projects should I build?",
  "Rewrite my resume summary",
];

export default function CoachPage({
  analysis,
  coachMessages,
  coachInput,
  setCoachInput,
  coachLoading,
  onAskCoach,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div>
          <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <Sparkles size={20} className="text-indigo-600" />
            Career Coach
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
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={coachLoading}
            onClick={() => onAskCoach(prompt)}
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
            Server is waking up or preparing your reply...
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onAskCoach();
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
  );
}
