export default function InfoBox({ label, value }) {
  return (
    <div className="bg-slate-50 rounded-xl p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-semibold text-sm text-slate-800 mt-1">{value}</p>
    </div>
  );
}
