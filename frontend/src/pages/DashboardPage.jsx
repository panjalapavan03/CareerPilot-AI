import {
  CheckCircle2,
  FileText,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import EmptyText from "../components/EmptyText";
import InfoBox from "../components/InfoBox";
import Recommendation from "../components/Recommendation";
import StatCard from "../components/StatCard";

export default function DashboardPage({ analysis, onChooseResume }) {
  const skills = Array.isArray(analysis?.detectedSkills) ? analysis.detectedSkills : [];
  const missingSections = Array.isArray(analysis?.missingSections)
    ? analysis.missingSections
    : [];
  const suggestions = Array.isArray(analysis?.suggestions) ? analysis.suggestions : [];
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

  return (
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
                Guide score based on detected headings, skills, and keyword overlap
              </p>
            </div>
            <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-2 rounded-lg font-medium">
              <Sparkles size={14} className="inline mr-1" />
              Analysis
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

              {hasJdMatch ? (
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
                    <InfoBox label="Section Score" value={`${score}/100`} />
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
              ) : (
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
                    Missing section headings
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {missingSections.map((item, index) => (
                      <span
                        key={index}
                        className="bg-amber-50 text-amber-700 px-3 py-1.5 rounded-lg text-xs"
                      >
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
                Upload a PDF or DOCX file to see your analysis results here.
              </p>
              <button
                onClick={onChooseResume}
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
              ? "Weighted blend of Skill Match (55%), Keyword Similarity (25%), and Section Completeness (20%)."
              : "Paste a Job Description above to see the role-specific match score."}
          </p>
          <p className="text-[11px] text-slate-400 text-center mt-2">
            Guide only — not an employer&apos;s actual ATS score.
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
              Generated from this candidate&apos;s resume, skill gaps, and job description headings.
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
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${badgeClass}`}
                          >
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
  );
}
