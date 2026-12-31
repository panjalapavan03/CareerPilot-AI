import { Clock3 } from "lucide-react";

export default function Recommendation({ title, description }) {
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
