import { AlertCircle, CheckCircle2 } from "lucide-react";

export default function AlertMessage({ type, message }) {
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
