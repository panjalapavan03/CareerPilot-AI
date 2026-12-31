import { BriefcaseBusiness, ExternalLink } from "lucide-react";
import { buildJobPlatformLinks } from "../utils/format";

export default function JobMatchingPage({
  jobRole,
  setJobRole,
  jobCompany,
  setJobCompany,
  jobLocation,
  setJobLocation,
}) {
  return (
    <div className="space-y-6 mb-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
          <BriefcaseBusiness size={20} className="text-indigo-600" />
          Apply on Top Job Platforms
        </h2>
        <p className="text-sm text-slate-500 mt-1 mb-5">
          Enter your target job role and optional company or location to open live search listings on LinkedIn, Naukri, Internshala, Unstop, Indeed, and Wellfound.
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
  );
}
