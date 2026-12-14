"use client";

import { useState, useEffect, useCallback } from "react";
import { UserPlus, Shield, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

interface StaffAccount {
  _id: string;
  name: string;
  email: string;
  role: "ADMIN" | "FLOOR" | "CASHIER";
  isActive: boolean;
}

export default function StaffManager() {
  const [users, setUsers] = useState<StaffAccount[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"FLOOR" | "CASHIER" | "ADMIN">("FLOOR");

  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadStaff = useCallback(async () => {
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      if (data.users) setUsers(data.users);
    } catch (err) {
      console.error("Failed to fetch staff list:", err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadStaff();
    })();
    return () => {
      active = false;
    };
  }, [loadStaff]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to create account" });
      } else {
        setFeedback({ type: "success", text: data.message });
        setName("");
        setEmail("");
        setPassword("");
        setRole("FLOOR");
        await loadStaff();
      }
    } catch {
      setFeedback({ type: "error", text: "Network error creating staff account." });
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (user: StaffAccount) => {
    setFeedback(null);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user._id, isActive: !user.isActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Action blocked" });
      } else {
        await loadStaff();
      }
    } catch {
      setFeedback({ type: "error", text: "Failed to toggle staff status." });
    }
  };

  return (
    <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-amber-500" />
          <h2 className="text-base font-bold text-white">Staff & Role Access Management</h2>
        </div>
        <span className="text-xs text-slate-400">{users.length} Active Accounts</span>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : "bg-red-500/10 border-red-500/30 text-red-400"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Create Staff Form */}
      <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Staff Full Name"
          className="bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
        />

        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="floor1@thundershine.lk"
          className="bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
        />

        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (min 6 chars)"
          className="bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
        />

        <select
          value={role}
          onChange={(e) => setRole(e.target.value as "FLOOR" | "CASHIER" | "ADMIN")}
          className="bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
        >
          <option value="FLOOR">Floor Advisor (Tablet)</option>
          <option value="CASHIER">Cashier (POS & Print)</option>
          <option value="ADMIN">Admin / Owner</option>
        </select>

        <button
          type="submit"
          disabled={creating}
          className="bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
          Create Account
        </button>
      </form>

      {/* Staff Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-slate-400 border-b border-slate-800 uppercase">
            <tr>
              <th className="py-2.5 px-3">Name</th>
              <th className="py-2.5 px-3">Email</th>
              <th className="py-2.5 px-3">Assigned Role</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Access Control</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {users.map((u) => (
              <tr key={u._id} className="text-slate-200">
                <td className="py-3 px-3 font-semibold">{u.name}</td>
                <td className="py-3 px-3 text-slate-400">{u.email}</td>
                <td className="py-3 px-3">
                  <span className="bg-amber-500/15 text-amber-400 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                    {u.role}
                  </span>
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`font-semibold ${
                      u.isActive ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {u.isActive ? "Active" : "Suspended"}
                  </span>
                </td>
                <td className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(u)}
                    className="text-xs font-semibold text-slate-400 hover:text-white underline cursor-pointer"
                  >
                    {u.isActive ? "Suspend" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}