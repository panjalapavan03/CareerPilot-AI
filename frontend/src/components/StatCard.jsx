export default function StatCard({ title, value, change, icon: Icon }) {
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
