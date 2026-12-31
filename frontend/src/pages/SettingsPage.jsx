import { useState } from "react";
import { LoaderCircle, Save, Trash2 } from "lucide-react";

export default function SettingsPage({
  user,
  saving,
  onSaveName,
  onDeleteAccount,
}) {
  const [nameInput, setNameInput] = useState(user?.fullName || "");
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-bold text-lg text-slate-900">Account Settings</h2>
        <p className="text-sm text-slate-500 mt-1 mb-6">
          Update your display name and review your account details.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveName(nameInput);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={100}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ""}
              className="w-full border border-slate-200 bg-slate-50 text-slate-500 rounded-xl px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Role
            </label>
            <input
              type="text"
              disabled
              value={user?.role || "CANDIDATE"}
              className="w-full border border-slate-200 bg-slate-50 text-slate-500 rounded-xl px-4 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving || nameInput.trim().length < 3}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2"
          >
            {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
            Save Changes
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-red-200 p-6">
        <h2 className="font-bold text-lg text-red-700">Danger Zone</h2>
        <p className="text-sm text-slate-600 mt-1 mb-4">
          Permanently delete your account, profile, and all uploaded resumes. This cannot be undone.
        </p>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2"
          >
            <Trash2 size={16} />
            Delete My Account
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={onDeleteAccount}
              className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2"
            >
              {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}
              Yes, Delete Permanently
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmDelete(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
