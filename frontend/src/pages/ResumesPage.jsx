import { FileText, LoaderCircle, Play, Trash2, Upload } from "lucide-react";
import EmptyText from "../components/EmptyText";
import { formatFileSize } from "../utils/format";

export default function ResumesPage({
  savedResumes,
  resumesLoading,
  lastResumeId,
  uploadLoading,
  onUploadNew,
  onSelectResume,
  onDeleteResume,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="font-bold text-lg text-slate-900">
            My Uploaded Resumes ({savedResumes.length})
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Every resume you upload is saved in the database so it stays available after restarts.
          </p>
        </div>
        <button
          type="button"
          onClick={onUploadNew}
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
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectResume(r.resumeId)}
                    disabled={uploadLoading}
                    className="bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Play size={14} />
                    {isSelected ? "Re-Analyze" : "Load & Analyze"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteResume(r.resumeId, r.fileName)}
                    disabled={uploadLoading}
                    title="Delete resume"
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyText text="You haven't uploaded any resumes yet. Click 'Upload New Resume' to get started." />
      )}
    </div>
  );
}
